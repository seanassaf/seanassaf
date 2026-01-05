import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, Send, Download, FileText, Copy, ExternalLink } from 'lucide-react';
import { useWalletStore } from '../store/useWalletStore';
import { useAuthStore } from '../store/useAuthStore';

export default function Dashboard() {
  const { wallet, isLoading, fetchWallet } = useWalletStore();
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    fetchWallet();
  }, [fetchWallet]);

  const copyAddress = () => {
    if (wallet?.address) {
      navigator.clipboard.writeText(wallet.address);
      alert('Address copied to clipboard!');
    }
  };

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Welcome back, {user?.name}!</h1>
        <p className="text-gray-600 mt-2">Manage your Tempo testnet wallet</p>
      </div>

      {/* Wallet Card */}
      <div className="bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg shadow-lg p-8 text-white mb-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center">
            <Wallet className="h-8 w-8 mr-3" />
            <div>
              <p className="text-sm opacity-90">Your Wallet Balance</p>
              <p className="text-4xl font-bold">
                {isLoading ? '...' : wallet?.balance || '0'} ETH
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white bg-opacity-20 rounded-lg p-4 backdrop-blur">
          <p className="text-xs opacity-90 mb-1">Wallet Address</p>
          <div className="flex items-center justify-between">
            <p className="font-mono text-sm">
              {wallet?.address ? formatAddress(wallet.address) : '...'}
            </p>
            <div className="flex gap-2">
              <button
                onClick={copyAddress}
                className="p-2 hover:bg-white hover:bg-opacity-20 rounded transition-colors"
                title="Copy address"
              >
                <Copy className="h-4 w-4" />
              </button>
              {wallet?.address && (
                <a
                  href={`https://testnet.temposcan.io/address/${wallet.address}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 hover:bg-white hover:bg-opacity-20 rounded transition-colors"
                  title="View on explorer"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="mt-4 text-xs opacity-75">
          <p>Network: Tempo Testnet (Chain ID: 42429)</p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/send"
          className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center mb-4">
            <div className="bg-blue-100 p-3 rounded-full">
              <Send className="h-6 w-6 text-blue-600" />
            </div>
            <h3 className="ml-4 text-lg font-semibold text-gray-900">Send Payment</h3>
          </div>
          <p className="text-gray-600">Transfer funds to wallet addresses or contacts</p>
        </Link>

        <Link
          to="/receive"
          className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center mb-4">
            <div className="bg-green-100 p-3 rounded-full">
              <Download className="h-6 w-6 text-green-600" />
            </div>
            <h3 className="ml-4 text-lg font-semibold text-gray-900">Receive Payment</h3>
          </div>
          <p className="text-gray-600">Get your wallet address and QR code</p>
        </Link>

        <Link
          to="/bulk-payments"
          className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center mb-4">
            <div className="bg-purple-100 p-3 rounded-full">
              <FileText className="h-6 w-6 text-purple-600" />
            </div>
            <h3 className="ml-4 text-lg font-semibold text-gray-900">Bulk Payments</h3>
          </div>
          <p className="text-gray-600">Upload CSV and pay multiple recipients</p>
        </Link>
      </div>

      {/* Network Info */}
      <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-sm font-semibold text-blue-900 mb-2">Tempo Testnet Information</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-blue-800">
          <div>
            <span className="font-medium">Chain ID:</span> 42429
          </div>
          <div>
            <span className="font-medium">RPC URL:</span> https://rpc.testnet.tempo.xyz
          </div>
          <div>
            <span className="font-medium">Transaction Cost:</span> Sub-millidollar
          </div>
          <div>
            <span className="font-medium">Finality:</span> Sub-second
          </div>
        </div>
      </div>
    </div>
  );
}
