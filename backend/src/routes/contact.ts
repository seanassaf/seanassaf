import express from 'express';
import { ethers } from 'ethers';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import prisma from '../db';

const router = express.Router();

// Get all contacts
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const userId = req.userId!;

    const contacts = await prisma.contact.findMany({
      where: { userId },
      orderBy: { name: 'asc' },
    });

    res.json({ contacts });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

// Add contact
router.post('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { name, address } = req.body;
    const userId = req.userId!;

    if (!name || !address) {
      return res.status(400).json({ error: 'Name and address are required' });
    }

    // Validate address
    if (!ethers.isAddress(address)) {
      return res.status(400).json({ error: 'Invalid wallet address' });
    }

    // Check if contact already exists
    const existing = await prisma.contact.findFirst({
      where: {
        userId,
        address,
      },
    });

    if (existing) {
      return res.status(400).json({ error: 'Contact with this address already exists' });
    }

    const contact = await prisma.contact.create({
      data: {
        userId,
        name,
        address,
      },
    });

    res.json({ contact });
  } catch (error) {
    console.error('Error creating contact:', error);
    res.status(500).json({ error: 'Failed to create contact' });
  }
});

// Update contact
router.put('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { name, address } = req.body;
    const userId = req.userId!;

    // Verify contact belongs to user
    const contact = await prisma.contact.findFirst({
      where: { id, userId },
    });

    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    // Validate address if provided
    if (address && !ethers.isAddress(address)) {
      return res.status(400).json({ error: 'Invalid wallet address' });
    }

    const updated = await prisma.contact.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(address && { address }),
      },
    });

    res.json({ contact: updated });
  } catch (error) {
    console.error('Error updating contact:', error);
    res.status(500).json({ error: 'Failed to update contact' });
  }
});

// Delete contact
router.delete('/:id', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    // Verify contact belongs to user
    const contact = await prisma.contact.findFirst({
      where: { id, userId },
    });

    if (!contact) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    await prisma.contact.delete({
      where: { id },
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting contact:', error);
    res.status(500).json({ error: 'Failed to delete contact' });
  }
});

export default router;
