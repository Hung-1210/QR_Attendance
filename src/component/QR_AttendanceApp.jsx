import { useState, useEffect, useRef } from 'react';
import { Camera, History, Download, RotateCcw, X } from 'lucide-react';

// Simulate ZXing library functionality
const decodeQRFromVideo = (video) => {
  // This is a placeholder - in real app, use @zxing/library
  return null;
};

const QR_AttendanceApp = () => {
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [lastScan, setLastScan] = useState(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanIntervalRef = useRef(null);

  // Load attendance history from storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('attendanceHistory');
    if (saved) {
      try {
        setAttendanceHistory(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load history:', e);
      }
    }
  }, []);

  // Save to storage whenever history changes
  useEffect(() => {
    localStorage.setItem('attendanceHistory', JSON.stringify(attendanceHistory));
  }, [attendanceHistory]);

  const startCamera = async () => {
    try {
      setScanError('');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        streamRef.current = stream;
        setIsScanning(true);
        
        // Start scanning interval
        scanIntervalRef.current = setInterval(() => {
          if (videoRef.current && videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA) {
            const result = decodeQRFromVideo(videoRef.current);
            if (result) {
              handleQRDetected(result);
            }
          }
        }, 300);
      }
    } catch (err) {
      setScanError('Không thể truy cập camera. Vui lòng cấp quyền camera.');
      console.error('Camera error:', err);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsScanning(false);
  };

  const handleQRDetected = (qrData) => {
    // Parse QR format: ATTEND:<MSSV>
    if (qrData.startsWith('ATTEND:')) {
      const mssv = qrData.substring(7).trim();
      if (mssv) {
        addAttendance(mssv);
        stopCamera();
      }
    } else {
      setScanError('Mã QR không đúng định dạng ATTEND:<MSSV>');
    }
  };

  // Simulate QR scan for demo purposes
  const simulateScan = () => {
    const testMSSV = `SV${Math.floor(Math.random() * 10000).toString().padStart(6, '0')}`;
    addAttendance(testMSSV);
  };

  const addAttendance = (mssv) => {
    const newRecord = {
      id: Date.now(),
      mssv: mssv,
      timestamp: new Date().toISOString(),
      date: new Date().toLocaleString('vi-VN')
    };
    
    setAttendanceHistory(prev => [newRecord, ...prev]);
    setLastScan(newRecord);
    
    // Clear last scan message after 3 seconds
    setTimeout(() => setLastScan(null), 3000);
  };

  const exportToCSV = () => {
    if (attendanceHistory.length === 0) {
      alert('Không có dữ liệu để xuất!');
      return;
    }

    const headers = ['STT', 'MSSV', 'Thời gian'];
    const rows = attendanceHistory.map((record, index) => [
      index + 1,
      record.mssv,
      record.date
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `attendance_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const resetHistory = () => {
    if (confirm('Bạn có chắc muốn xóa toàn bộ lịch sử điểm danh?')) {
      setAttendanceHistory([]);
      setLastScan(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-4xl mx-auto p-4">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-4">
          <h1 className="text-3xl font-bold text-gray-800 text-center">
            📱 QR Attendance
          </h1>
          <p className="text-gray-600 text-center mt-2">
            Hệ thống điểm danh bằng mã QR
          </p>
        </div>

        {/* Scanner Section */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-4">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Camera className="w-5 h-5" />
            Quét mã QR
          </h2>

          {!isScanning ? (
            <div className="space-y-4">
              <button
                onClick={startCamera}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Camera className="w-5 h-5" />
                Bắt đầu quét
              </button>
              
              {/* Demo button for testing */}
              <button
                onClick={simulateScan}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
              >
                🧪 Quét thử (Demo)
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="relative bg-black rounded-lg overflow-hidden" style={{ height: '300px' }}>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 border-4 border-blue-500 m-8 rounded-lg pointer-events-none"></div>
              </div>
              
              <button
                onClick={stopCamera}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <X className="w-5 h-5" />
                Dừng quét
              </button>
            </div>
          )}

          {scanError && (
            <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {scanError}
            </div>
          )}

          {lastScan && (
            <div className="mt-4 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
              ✅ Đã điểm danh: <strong>{lastScan.mssv}</strong> lúc {lastScan.date}
            </div>
          )}
        </div>

        {/* History Section */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <History className="w-5 h-5" />
              Lịch sử điểm danh ({attendanceHistory.length})
            </h2>
            
            <div className="flex gap-2">
              <button
                onClick={exportToCSV}
                disabled={attendanceHistory.length === 0}
                className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white font-semibold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Xuất CSV
              </button>
              
              <button
                onClick={resetHistory}
                disabled={attendanceHistory.length === 0}
                className="bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white font-semibold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
            </div>
          </div>

          {attendanceHistory.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <History className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p>Chưa có lịch sử điểm danh</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">STT</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">MSSV</th>
                    <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Thời gian</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceHistory.map((record, index) => (
                    <tr key={record.id} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm text-gray-700">{index + 1}</td>
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{record.mssv}</td>
                      <td className="px-4 py-3 text-sm text-gray-700">{record.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-gray-600 text-sm">
          <p>💡 Mã QR phải có định dạng: <code className="bg-gray-100 px-2 py-1 rounded">ATTEND:&lt;MSSV&gt;</code></p>
          <p className="mt-2">Ví dụ: ATTEND:SV123456</p>
        </div>
      </div>
    </div>
  );
}
export default QR_AttendanceApp;