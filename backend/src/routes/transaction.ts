import express from 'express';
import { ethers } from 'ethers';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { sendTransaction, getWalletByUserId } from '../services/wallet';
import prisma from '../db';

const router = express.Router();

// Send payment
router.post('/send', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { recipient, amount, tokenAddress } = req.body;

    if (!recipient || !amount) {
      return res.status(400).json({ error: 'Recipient and amount are required' });
    }

    const userId = req.userId!;
    let toAddress = recipient;
    let contactName: string | undefined;

    // Check if recipient is a contact name
    if (!ethers.isAddress(recipient)) {
      const contact = await prisma.contact.findFirst({
        where: {
          userId,
          name: recipient,
        },
      });

      if (!contact) {
        return res.status(400).json({ error: 'Contact not found' });
      }

      toAddress = contact.address;
      contactName = contact.name;
    }

    // Validate address
    if (!ethers.isAddress(toAddress)) {
      return res.status(400).json({ error: 'Invalid recipient address' });
    }

    // Get user's wallet
    const wallet = await getWalletByUserId(userId);
    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    // Create transaction record
    const transaction = await prisma.transaction.create({
      data: {
        userId,
        fromAddress: wallet.address,
        toAddress,
        amount,
        tokenAddress,
        status: 'PROCESSING',
        type: 'SEND',
        contactName,
      },
    });

    // Execute transaction
    try {
      const result = await sendTransaction(userId, toAddress, amount, tokenAddress);

      // Update transaction with hash and status
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: {
          txHash: result.txHash,
          status: 'COMPLETED',
        },
      });

      res.json({
        success: true,
        txHash: result.txHash,
        transaction: {
          id: transaction.id,
          toAddress,
          amount,
          contactName,
        },
      });
    } catch (error: any) {
      // Mark transaction as failed
      await prisma.transaction.update({
        where: { id: transaction.id },
        data: { status: 'FAILED' },
      });

      throw error;
    }
  } catch (error: any) {
    console.error('Transaction error:', error);
    res.status(500).json({ error: error.message || 'Transaction failed' });
  }
});

// Get transaction history
router.get('/history', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;
    const { limit = 50, offset = 0 } = req.query;

    const transactions = await prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: Number(limit),
      skip: Number(offset),
    });

    res.json({ transactions });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
});

// Get single transaction
router.get('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    const transaction = await prisma.transaction.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!transaction) {
      return res.status(404).json({ error: 'Transaction not found' });
    }

    res.json({ transaction });
  } catch (error) {
    console.error('Error fetching transaction:', error);
    res.status(500).json({ error: 'Failed to fetch transaction' });
  }
});

export default router;
