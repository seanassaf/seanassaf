import express from 'express';
import multer from 'multer';
import { parse } from 'csv-parse/sync';
import { ethers } from 'ethers';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { sendTransaction, getWalletByUserId } from '../services/wallet';
import prisma from '../db';

const router = express.Router();

// Configure multer for file upload
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  },
});

// Upload and parse CSV file
router.post('/upload', authenticateToken, upload.single('file'), async (req: AuthRequest, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const userId = req.userId!;
    const fileContent = req.file.buffer.toString('utf-8');

    // Parse CSV
    const records = parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });

    if (records.length === 0) {
      return res.status(400).json({ error: 'CSV file is empty' });
    }

    // Validate CSV structure
    const items: { address: string; amount: string }[] = [];
    let totalAmount = 0;

    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      const address = record.address || record.Address || record.wallet || record.Wallet;
      const amount = record.amount || record.Amount;

      if (!address || !amount) {
        return res.status(400).json({
          error: `Invalid CSV format at row ${i + 1}. Required columns: address, amount`,
        });
      }

      // Validate address
      if (!ethers.isAddress(address)) {
        return res.status(400).json({
          error: `Invalid wallet address at row ${i + 1}: ${address}`,
        });
      }

      // Validate amount
      const amountNum = parseFloat(amount);
      if (isNaN(amountNum) || amountNum <= 0) {
        return res.status(400).json({
          error: `Invalid amount at row ${i + 1}: ${amount}`,
        });
      }

      items.push({ address, amount: amount.toString() });
      totalAmount += amountNum;
    }

    // Create bulk payment record
    const bulkPayment = await prisma.bulkPayment.create({
      data: {
        userId,
        fileName: req.file.originalname,
        totalAmount: totalAmount.toString(),
        status: 'DRAFT',
      },
    });

    // Create bulk payment items
    await Promise.all(
      items.map((item, index) =>
        prisma.bulkPaymentItem.create({
          data: {
            bulkPaymentId: bulkPayment.id,
            address: item.address,
            amount: item.amount,
            order: index,
            status: 'PENDING',
          },
        })
      )
    );

    // Fetch created items
    const createdItems = await prisma.bulkPaymentItem.findMany({
      where: { bulkPaymentId: bulkPayment.id },
      orderBy: { order: 'asc' },
    });

    res.json({
      bulkPayment: {
        id: bulkPayment.id,
        fileName: bulkPayment.fileName,
        totalAmount: bulkPayment.totalAmount,
        itemCount: createdItems.length,
        status: bulkPayment.status,
        createdAt: bulkPayment.createdAt,
      },
      items: createdItems,
    });
  } catch (error: any) {
    console.error('Error uploading bulk payment:', error);
    res.status(500).json({ error: error.message || 'Failed to upload file' });
  }
});

// Get all bulk payments
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;

    const bulkPayments = await prisma.bulkPayment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        items: {
          orderBy: { order: 'asc' },
        },
      },
    });

    res.json({ bulkPayments });
  } catch (error) {
    console.error('Error fetching bulk payments:', error);
    res.status(500).json({ error: 'Failed to fetch bulk payments' });
  }
});

// Get single bulk payment with items
router.get('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    const bulkPayment = await prisma.bulkPayment.findFirst({
      where: { id, userId },
      include: {
        items: {
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!bulkPayment) {
      return res.status(404).json({ error: 'Bulk payment not found' });
    }

    res.json({ bulkPayment });
  } catch (error) {
    console.error('Error fetching bulk payment:', error);
    res.status(500).json({ error: 'Failed to fetch bulk payment' });
  }
});

// Update bulk payment item (modify amount or remove)
router.put('/items/:itemId', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { itemId } = req.params;
    const { amount, status } = req.body;
    const userId = req.userId!;

    // Verify item belongs to user's bulk payment
    const item = await prisma.bulkPaymentItem.findFirst({
      where: {
        id: itemId,
        bulkPayment: { userId },
      },
      include: { bulkPayment: true },
    });

    if (!item) {
      return res.status(404).json({ error: 'Item not found' });
    }

    // Don't allow changes to completed/processing bulk payments
    if (item.bulkPayment.status !== 'DRAFT') {
      return res.status(400).json({ error: 'Cannot modify non-draft bulk payment' });
    }

    const updateData: any = {};

    if (amount !== undefined) {
      const amountNum = parseFloat(amount);
      if (isNaN(amountNum) || amountNum <= 0) {
        return res.status(400).json({ error: 'Invalid amount' });
      }
      updateData.amount = amount.toString();
      updateData.status = 'MODIFIED';
    }

    if (status === 'REMOVED') {
      updateData.status = 'REMOVED';
    }

    const updated = await prisma.bulkPaymentItem.update({
      where: { id: itemId },
      data: updateData,
    });

    // Recalculate total amount
    const allItems = await prisma.bulkPaymentItem.findMany({
      where: {
        bulkPaymentId: item.bulkPaymentId,
        status: { not: 'REMOVED' },
      },
    });

    const newTotal = allItems.reduce((sum, i) => sum + parseFloat(i.amount), 0);

    await prisma.bulkPayment.update({
      where: { id: item.bulkPaymentId },
      data: { totalAmount: newTotal.toString() },
    });

    res.json({ item: updated });
  } catch (error) {
    console.error('Error updating item:', error);
    res.status(500).json({ error: 'Failed to update item' });
  }
});

// Execute bulk payment
router.post('/:id/execute', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;
    const { tokenAddress } = req.body;

    // Get bulk payment with items
    const bulkPayment = await prisma.bulkPayment.findFirst({
      where: { id, userId },
      include: {
        items: {
          where: { status: { notIn: ['REMOVED', 'COMPLETED'] } },
          orderBy: { order: 'asc' },
        },
      },
    });

    if (!bulkPayment) {
      return res.status(404).json({ error: 'Bulk payment not found' });
    }

    if (bulkPayment.status === 'PROCESSING') {
      return res.status(400).json({ error: 'Bulk payment is already processing' });
    }

    if (bulkPayment.status === 'COMPLETED') {
      return res.status(400).json({ error: 'Bulk payment already completed' });
    }

    if (bulkPayment.items.length === 0) {
      return res.status(400).json({ error: 'No items to process' });
    }

    // Update status to processing
    await prisma.bulkPayment.update({
      where: { id },
      data: { status: 'PROCESSING' },
    });

    // Get user's wallet
    const wallet = await getWalletByUserId(userId);
    if (!wallet) {
      await prisma.bulkPayment.update({
        where: { id },
        data: { status: 'FAILED' },
      });
      return res.status(404).json({ error: 'Wallet not found' });
    }

    // Execute transactions
    const results = [];
    let successCount = 0;
    let failCount = 0;

    for (const item of bulkPayment.items) {
      try {
        // Create transaction record
        const transaction = await prisma.transaction.create({
          data: {
            userId,
            fromAddress: wallet.address,
            toAddress: item.address,
            amount: item.amount,
            tokenAddress,
            status: 'PROCESSING',
            type: 'BULK',
            bulkPaymentId: id,
          },
        });

        // Execute transaction
        const result = await sendTransaction(userId, item.address, item.amount, tokenAddress);

        // Update transaction and item
        await prisma.transaction.update({
          where: { id: transaction.id },
          data: {
            txHash: result.txHash,
            status: 'COMPLETED',
          },
        });

        await prisma.bulkPaymentItem.update({
          where: { id: item.id },
          data: { status: 'COMPLETED' },
        });

        results.push({
          address: item.address,
          amount: item.amount,
          status: 'success',
          txHash: result.txHash,
        });
        successCount++;
      } catch (error: any) {
        console.error(`Transaction failed for ${item.address}:`, error);

        await prisma.bulkPaymentItem.update({
          where: { id: item.id },
          data: { status: 'FAILED' },
        });

        results.push({
          address: item.address,
          amount: item.amount,
          status: 'failed',
          error: error.message,
        });
        failCount++;
      }
    }

    // Update bulk payment status
    const finalStatus = failCount === 0 ? 'COMPLETED' : failCount === bulkPayment.items.length ? 'FAILED' : 'COMPLETED';
    await prisma.bulkPayment.update({
      where: { id },
      data: {
        status: finalStatus,
        executedAt: new Date(),
      },
    });

    res.json({
      success: true,
      bulkPaymentId: id,
      totalTransactions: bulkPayment.items.length,
      successCount,
      failCount,
      results,
    });
  } catch (error: any) {
    console.error('Error executing bulk payment:', error);

    // Mark as failed
    await prisma.bulkPayment.update({
      where: { id: req.params.id },
      data: { status: 'FAILED' },
    });

    res.status(500).json({ error: error.message || 'Failed to execute bulk payment' });
  }
});

// Delete bulk payment (only draft)
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    const bulkPayment = await prisma.bulkPayment.findFirst({
      where: { id, userId },
    });

    if (!bulkPayment) {
      return res.status(404).json({ error: 'Bulk payment not found' });
    }

    if (bulkPayment.status !== 'DRAFT') {
      return res.status(400).json({ error: 'Can only delete draft bulk payments' });
    }

    await prisma.bulkPayment.delete({
      where: { id },
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting bulk payment:', error);
    res.status(500).json({ error: 'Failed to delete bulk payment' });
  }
});

export default router;
