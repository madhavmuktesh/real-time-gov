import React, { useState, useRef, useContext } from 'react';
import { AuthContext } from '../../context/AuthContext';
import api from '../../services/api';

const OfficerPortal = () => {
  const { user } = useContext(AuthContext);

  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [logId, setLogId] = useState(null);
  const [comment, setComment] = useState('');
  const [expectedCheckOut, setExpectedCheckOut] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [photoData, setPhotoData] = useState(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  const startCamera = async () => {
    setError(null);
    setIsCameraActive(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' }
      });

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setError('Camera access denied or unavailable.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      const tracks = videoRef.current.srcObject.getTracks();
      tracks.forEach((track) => track.stop());
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;

    if (!canvas || !video) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    setPhotoData(canvas.toDataURL('image/jpeg'));
    stopCamera();
  };

  const fetchLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by this browser.'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) =>
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          }),
        () => reject(new Error('Unable to retrieve location.'))
      );
    });
  };

  const handleCheckIn = async () => {
    setIsProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      if (!photoData) {
        throw new Error('Please take a picture first.');
      }

      if (!expectedCheckOut) {
        throw new Error('Please enter shift timing / expected check-out time.');
      }

      const coords = await fetchLocation();

      const response = await api.post('/officers/check-in', {
        officerId: user.id,
        lat: coords.lat,
        lng: coords.lng,
        expectedCheckOut,
        checkInPhotoUrl: photoData,
        initialComment: comment || 'Checked in to office.',
      });

      setIsCheckedIn(true);
      setLogId(response.data.log._id);
      setSuccess('Check-in successful.');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Check-in failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCheckOut = async () => {
    setIsProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      await api.post('/officers/check-out', {
        officerId: user.id,
        logId,
        closingComment: comment,
      });

      setIsCheckedIn(false);
      setLogId(null);
      setPhotoData(null);
      setExpectedCheckOut('');
      setComment('');
      setSuccess('Check-out successful.');
    } catch (err) {
      setError(err.response?.data?.message || 'Check-out failed.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateComment = async () => {
    if (!isCheckedIn || !logId) return;

    setIsProcessing(true);
    setError(null);
    setSuccess(null);

    try {
      await api.put('/officers/status', {
        officerId: user.id,
        logId,
        newStatus: 'Working',
        updateComment: comment,
      });

      setSuccess('Comment updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update comment.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-900 p-4 md:p-8 font-sans">
      <div className="max-w-2xl mx-auto bg-white/10 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden text-slate-100">
        
        <div className="bg-white/5 border-b border-white/10 p-6 flex justify-between items-center backdrop-blur-md">
          <div>
            <h2 className="text-2xl font-extrabold tracking-wide">{user?.name || 'Officer'}</h2>
            <p className="text-slate-400 text-sm font-medium mt-1">Attendance Log Portal</p>
          </div>

          <span
            className={`px-4 py-1.5 rounded-full text-sm font-bold shadow-sm border ${
              isCheckedIn
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                : 'bg-slate-500/20 text-slate-300 border-slate-500/50'
            }`}
          >
            {isCheckedIn ? 'Checked In' : 'Not Checked In'}
          </span>
        </div>

        <div className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-red-500/20 border border-red-500/50 text-red-200 rounded-xl text-sm font-medium">
              {error}
            </div>
          )}

          {success && (
            <div className="p-4 bg-emerald-500/20 border border-emerald-500/50 text-emerald-200 rounded-xl text-sm font-medium">
              {success}
            </div>
          )}

          {!photoData && !isCameraActive && !isCheckedIn && (
            <button
              onClick={startCamera}
              className="w-full py-4 bg-white/5 hover:bg-white/10 text-slate-200 rounded-2xl border-2 border-dashed border-white/30 transition-all font-semibold"
            >
              Open Camera
            </button>
          )}

          {isCameraActive && !isCheckedIn && (
            <div>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full rounded-2xl bg-black shadow-inner border border-white/20"
              />
              <button
                onClick={capturePhoto}
                className="w-full mt-3 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold shadow-lg transition-all"
              >
                Capture Photo
              </button>
            </div>
          )}

          <canvas ref={canvasRef} className="hidden" />

          {photoData && (
            <div className="relative group">
              <img
                src={photoData}
                alt="Attendance capture"
                className="w-full max-h-80 object-cover rounded-2xl border border-white/20 shadow-lg"
              />
              {!isCheckedIn && (
                <button
                  onClick={() => setPhotoData(null)}
                  className="absolute top-3 right-3 bg-red-500/80 backdrop-blur-md text-white px-4 py-1.5 rounded-full text-sm font-bold hover:bg-red-500 transition-all"
                >
                  Retake
                </button>
              )}
            </div>
          )}

          <div>
            <label className="block text-sm font-bold text-slate-300 mb-2">
              Shift End Time
            </label>
            <input
              type="datetime-local"
              value={expectedCheckOut}
              onChange={(e) => setExpectedCheckOut(e.target.value)}
              disabled={isCheckedIn}
              className="w-full p-4 bg-slate-900/50 border border-white/20 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-400 text-white shadow-inner"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-300 mb-2">
              Comments
            </label>
            <textarea
              className="w-full p-4 bg-slate-900/50 border border-white/20 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-400 text-white placeholder-slate-500 shadow-inner resize-none"
              placeholder="Enter attendance note or work comment..."
              rows="4"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>

          {isCheckedIn && (
            <button
              onClick={handleUpdateComment}
              disabled={isProcessing || !comment.trim()}
              className="w-full py-3 bg-amber-600 hover:bg-amber-500 text-white rounded-2xl font-bold shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all border border-amber-500/50"
            >
              Update Comment
            </button>
          )}

          <button
            onClick={isCheckedIn ? handleCheckOut : handleCheckIn}
            disabled={isProcessing || (!isCheckedIn && !photoData)}
            className={`w-full py-4 rounded-2xl font-bold shadow-lg transition-all border ${
              isCheckedIn
                ? 'bg-red-600 hover:bg-red-500 text-white border-red-500/50'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500/50'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isProcessing
              ? 'Processing...'
              : isCheckedIn
              ? 'Check Out'
              : 'Check In'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default OfficerPortal;