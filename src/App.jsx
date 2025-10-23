import { useState } from 'react';
import axios from 'axios';

export default function App() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    setResult('');

    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await axios.post('/api/transform', formData, {
        responseType: 'blob',
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResult(URL.createObjectURL(res.data));
    } catch (err) {
      setError(err.response?.data?.message || 'Lỗi xử lý ảnh');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50 p-4">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl shadow-xl p-8 mt-10">
        <h1 className="text-4xl font-bold text-center mb-2 bg-gradient-to-r from-yellow-600 to-orange-600 bg-clip-text text-transparent">
          Ghibli Trump Hair
        </h1>
        <p className="text-center text-gray-600 mb-8">
          Upload ảnh người → Tóc vàng Trump → Phong cách Ghibli
        </p>

        <input
          type="file"
          accept="image/*"
          onChange={(e) => setFile(e.target.files[0])}
          className="w-full p-4 border-2 border-dashed border-yellow-400 rounded-lg mb-4 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-yellow-500 file:text-white hover:file:bg-yellow-600"
        />

        <button
          onClick={handleSubmit}
          disabled={!file || loading}
          className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-bold py-4 rounded-lg disabled:opacity-50 transition transform hover:scale-105"
        >
          {loading ? 'Đang biến hình...' : 'Biến thành Ghibli Trump!'}
        </button>

        {error && (
          <div className="mt-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-8">
            <h2 className="text-2xl font-bold mb-4 text-center">Kết quả:</h2>
            <img src={result} alt="Result" className="w-full rounded-lg shadow-2xl" />
          </div>
        )}
      </div>
    </div>
  );
}