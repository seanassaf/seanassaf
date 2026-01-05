import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Upload, FileText, Loader2, Eye, Trash2 } from 'lucide-react';
import api from '../api/client';

interface BulkPayment {
  id: string;
  fileName: string;
  totalAmount: string;
  status: string;
  createdAt: string;
  executedAt?: string;
  items: any[];
}

export default function BulkPayments() {
  const [bulkPayments, setBulkPayments] = useState<BulkPayment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    fetchBulkPayments();
  }, []);

  const fetchBulkPayments = async () => {
    try {
      const response = await api.get('/bulk-payments');
      setBulkPayments(response.data.bulkPayments);
    } catch (error) {
      console.error('Failed to fetch bulk payments:', error);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setSuccess('');
    setIsUploading(true);

    const formData = new FormData();
    formData.append('file', file);

    try {
      await api.post('/bulk-payments/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setSuccess('File uploaded successfully! Review and execute the payments.');
      fetchBulkPayments();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to upload file');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this bulk payment?')) return;

    try {
      await api.delete(`/bulk-payments/${id}`);
      fetchBulkPayments();
    } catch (error) {
      console.error('Failed to delete bulk payment:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT':
        return 'bg-gray-100 text-gray-800';
      case 'PROCESSING':
        return 'bg-yellow-100 text-yellow-800';
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'FAILED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Bulk Payments</h1>
        <p className="text-gray-600 mt-2">Upload CSV files to pay multiple recipients at once</p>
      </div>

      {/* Upload Section */}
      <div className="bg-white rounded-lg shadow p-6 mb-8">
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
          <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Upload CSV File</h3>
          <p className="text-sm text-gray-600 mb-4">
            CSV should contain columns: <code className="bg-gray-100 px-2 py-1 rounded">address</code> and{' '}
            <code className="bg-gray-100 px-2 py-1 rounded">amount</code>
          </p>

          <label className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-50">
            {isUploading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="h-5 w-5" />
                Choose File
              </>
            )}
            <input
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              disabled={isUploading}
              className="hidden"
            />
          </label>
        </div>

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        {success && (
          <div className="mt-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded">
            {success}
          </div>
        )}
      </div>

      {/* CSV Format Example */}
      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-8">
        <h3 className="text-sm font-semibold text-gray-900 mb-2">CSV Format Example</h3>
        <pre className="text-xs bg-white p-3 rounded border border-gray-200 overflow-x-auto">
{`address,amount
0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb,0.1
0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed,0.5
0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359,1.0`}
        </pre>
      </div>

      {/* Bulk Payments List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Your Bulk Payments</h2>
        </div>

        {bulkPayments.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p>No bulk payments yet. Upload a CSV file to get started!</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {bulkPayments.map((payment) => (
              <div key={payment.id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-semibold text-gray-900">{payment.fileName}</h3>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(payment.status)}`}>
                        {payment.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                      <span>Recipients: {payment.items.length}</span>
                      <span>Total: {payment.totalAmount} ETH</span>
                      <span>Created: {formatDate(payment.createdAt)}</span>
                      {payment.executedAt && <span>Executed: {formatDate(payment.executedAt)}</span>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Link
                      to={`/bulk-payments/${payment.id}`}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      <Eye className="h-4 w-4" />
                      View Details
                    </Link>
                    {payment.status === 'DRAFT' && (
                      <button
                        onClick={() => handleDelete(payment.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
