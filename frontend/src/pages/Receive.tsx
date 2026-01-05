import { useState, useEffect } from 'react';
import { Copy, Download, QrCode } from 'lucide-react';
import api from '../api/client';
import { useWalletStore } from '../store/useWalletStore';

export default function Receive() {
  const { wallet } = useWalletStore();
  const [qrCode, setQrCode] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchQRCode();
  }, []);

  const fetchQRCode = async () => {
    try {
      const response = await api.get('/wallet/qr');
      setQrCode(response.data.qrCode);
    } catch (error) {
      console.error('Failed to fetch QR code:', error);
    }
  };

  const copyAddress = () => {
    if (wallet?.address) {
      navigator.clipboard.writeText(wallet.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const downloadQRCode = () => {
    if (qrCode) {
      const link = document.createElement('a');
      link.href = qrCode;
      link.download = 'tempo-wallet-qr.png';
      link.click();
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Receive Payment</h1>
        <p className="text-gray-600 mt-2">Share your wallet address or QR code to receive funds</p>
      </div>

      <div className="bg-white rounded-lg shadow p-8">
        {/* QR Code */}
        <div className="flex justify-center mb-8">
          {qrCode ? (
            <div className="relative">
              <img src={qrCode} alt="Wallet QR Code" className="w-64 h-64 border-4 border-gray-200 rounded-lg" />
              <div className="absolute -top-3 -right-3 bg-blue-600 text-white p-2 rounded-full">
                <QrCode className="h-6 w-6" />
              </div>
            </div>
          ) : (
            <div className="w-64 h-64 bg-gray-100 rounded-lg flex items-center justify-center">
              <QrCode className="h-16 w-16 text-gray-400" />
            </div>
          )}
        </div>

        {/* Wallet Address */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Your Wallet Address
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={wallet?.address || ''}
              readOnly
              className="flex-1 px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 font-mono text-sm"
            />
            <button
              onClick={copyAddress}
              className="px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              <Copy className="h-4 w-4" />
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <button
            onClick={downloadQRCode}
            disabled={!qrCode}
            className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg font-medium hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="h-5 w-5" />
            Download QR Code
          </button>
        </div>
      </div>

      {/* Info Box */}
      <div className="mt-6 bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-gray-900 mb-2">How to Receive</h3>
        <ul className="text-sm text-gray-600 space-y-1">
          <li>• Share your wallet address with the sender</li>
          <li>• Or let them scan your QR code</li>
          <li>• Funds will appear in your wallet almost instantly</li>
          <li>• Make sure the sender is using Tempo testnet</li>
        </ul>
      </div>
    </div>
  );
}
