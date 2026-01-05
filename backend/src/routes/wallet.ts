import express from 'express';
import QRCode from 'qrcode';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { getWalletByUserId } from '../services/wallet';

const router = express.Router();

// Get wallet info
router.get('/', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const wallet = await getWalletByUserId(req.userId!);

    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    res.json({ wallet });
  } catch (error) {
    console.error('Error fetching wallet:', error);
    res.status(500).json({ error: 'Failed to fetch wallet' });
  }
});

// Generate QR code for wallet address
router.get('/qr', authenticateToken, async (req: AuthRequest, res) => {
  try {
    const wallet = await getWalletByUserId(req.userId!);

    if (!wallet) {
      return res.status(404).json({ error: 'Wallet not found' });
    }

    // Generate QR code
    const qrCodeDataUrl = await QRCode.toDataURL(wallet.address, {
      width: 300,
      margin: 2,
    });

    res.json({
      address: wallet.address,
      qrCode: qrCodeDataUrl,
    });
  } catch (error) {
    console.error('Error generating QR code:', error);
    res.status(500).json({ error: 'Failed to generate QR code' });
  }
});

export default router;
