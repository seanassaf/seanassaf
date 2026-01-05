import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit2, Trash2, Check, X, Play, Loader2 } from 'lucide-react';
import api from '../api/client';

interface BulkPaymentItem {
  id: string;
  address: string;
  amount: string;
  status: string;
  order: number;
}

interface BulkPayment {
  id: string;
  fileName: string;
  totalAmount: string;
  status: string;
  createdAt: string;
  executedAt?: string;
  items: BulkPaymentItem[];
}

export default function BulkPaymentDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [bulkPayment, setBulkPayment] = useState<BulkPayment | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchBulkPayment();
  }, [id]);

  const fetchBulkPayment = async () => {
    try {
      const response = await api.get(`/bulk-payments/${id}`);
      setBulkPayment(response.data.bulkPayment);
    } catch (error) {
      console.error('Failed to fetch bulk payment:', error);
    }
  };

  const handleEdit = (item: BulkPaymentItem) => {
    setEditingId(item.id);
    setEditAmount(item.amount);
  };

  const handleSaveEdit = async (itemId: string) => {
    try {
      await api.put(`/bulk-payments/items/${itemId}`, { amount: editAmount });
      setEditingId(null);
      fetchBulkPayment();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to update item');
    }
  };

  const handleRemove = async (itemId: string) => {
    if (!confirm('Remove this item from the bulk payment?')) return;

    try {
      await api.put(`/bulk-payments/items/${itemId}`, { status: 'REMOVED' });
      fetchBulkPayment();
    } catch (error) {
      console.error('Failed to remove item:', error);
    }
  };

  const handleExecute = async () => {
    if (!confirm('Execute all pending payments? This action cannot be undone.')) return;

    setError('');
    setSuccess('');
    setIsExecuting(true);

    try {
      const response = await api.post(`/bulk-payments/${id}/execute`);
      setSuccess(
        `Bulk payment executed! ${response.data.successCount} succeeded, ${response.data.failCount} failed.`
      );
      fetchBulkPayment();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to execute bulk payment');
    } finally {
      setIsExecuting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-gray-100 text-gray-800';
      case 'MODIFIED':
        return 'bg-blue-100 text-blue-800';
      case 'REMOVED':
        return 'bg-red-100 text-red-800';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'FAILED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const activeItems = bulkPayment?.items.filter((item) => item.status !== 'REMOVED') || [];
  const removedItems = bulkPayment?.items.filter((item) => item.status === 'REMOVED') || [];

  if (!bulkPayment) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/bulk-payments')}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Bulk Payments
        </button>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{bulkPayment.fileName}</h1>
            <p className="text-gray-600 mt-2">
              Review and manage payment details before execution
            </p>
          </div>
          {bulkPayment.status === 'DRAFT' && activeItems.length > 0 && (
            <button
              onClick={handleExecute}
              disabled={isExecuting}
              className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
            >
              {isExecuting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Executing...
                </>
              ) : (
                <>
                  <Play className="h-5 w-5" />
                  Execute Payments
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-600">Total Amount</p>
          <p className="text-2xl font-bold text-gray-900">{bulkPayment.totalAmount} ETH</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-600">Active Recipients</p>
          <p className="text-2xl font-bold text-gray-900">{activeItems.length}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-600">Status</p>
          <p className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(bulkPayment.status)}`}>
            {bulkPayment.status}
          </p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <p className="text-sm text-gray-600">Created</p>
          <p className="text-lg font-semibold text-gray-900">
            {new Date(bulkPayment.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Messages */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-6 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
          {success}
        </div>
      )}

      {/* Active Items */}
      <div className="bg-white rounded-lg shadow overflow-hidden mb-6">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Payment Items</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  #
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Wallet Address
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount (ETH)
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                {bulkPayment.status === 'DRAFT' && (
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {activeItems.map((item, index) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {index + 1}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                    {item.address}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {editingId === item.id ? (
                      <input
                        type="number"
                        step="0.000001"
                        value={editAmount}
                        onChange={(e) => setEditAmount(e.target.value)}
                        className="w-32 px-2 py-1 border border-gray-300 rounded"
                      />
                    ) : (
                      item.amount
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(item.status)}`}>
                      {item.status}
                    </span>
                  </td>
                  {bulkPayment.status === 'DRAFT' && (
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      {editingId === item.id ? (
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleSaveEdit(item.id)}
                            className="p-1 text-green-600 hover:bg-green-50 rounded"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="p-1 text-gray-600 hover:bg-gray-50 rounded"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleEdit(item)}
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleRemove(item.id)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Removed Items */}
      {removedItems.length > 0 && (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Removed Items</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Wallet Address
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Amount (ETH)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {removedItems.map((item) => (
                  <tr key={item.id} className="opacity-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-gray-900">
                      {item.address}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.amount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
