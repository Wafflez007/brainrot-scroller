import { useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

const FaceTracker = ({ onSmileChange, onError, isSmiling = false }) => {
  const videoRef = useRef(null);
  const onSmileRef = useRef(onSmileChange);
  const onErrorRef = useRef(onError);
  const [status, setStatus] = useState('LOADING VISION...');

  useEffect(() => {
    onSmileRef.current = onSmileChange;
    onErrorRef.current = onError;
  }, [onSmileChange, onError]);

  useEffect(() => {
    let cancelled = false;
    let faceLandmarker = null;
    let animationFrameId = null;
    let mediaStream = null;

    const predictWebcam = () => {
      if (cancelled || !faceLandmarker || !videoRef.current) return;

      const video = videoRef.current;
      if (video.readyState >= 2) {
        try {
          const results = faceLandmarker.detectForVideo(video, performance.now());
          if (results.faceBlendshapes && results.faceBlendshapes.length > 0) {
            const shapes = results.faceBlendshapes[0].categories;
            const smileLeft = shapes.find((s) => s.categoryName === 'mouthSmileLeft')?.score || 0;
            const smileRight = shapes.find((s) => s.categoryName === 'mouthSmileRight')?.score || 0;
            const smileFactor = (smileLeft + smileRight) / 2;
            onSmileRef.current?.(smileFactor > 0.4);
          } else {
            onSmileRef.current?.(false);
          }
        } catch {
          // Skip transient frame errors cleanly
        }
      }

      animationFrameId = window.requestAnimationFrame(predictWebcam);
    };

    const setup = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('WEBCAM API UNAVAILABLE');
        }

        const filesetResolver = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm'
        );
        if (cancelled) return;

        faceLandmarker = await FaceLandmarker.createFromOptions(filesetResolver, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
            delegate: 'GPU',
          },
          outputFaceBlendshapes: true,
          runningMode: 'VIDEO',
          numFaces: 1,
        });
        if (cancelled) {
          faceLandmarker.close();
          return;
        }

        mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (cancelled) {
          mediaStream.getTracks().forEach((t) => t.stop());
          return;
        }

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          videoRef.current.addEventListener('loadeddata', predictWebcam, { once: true });
          setStatus('ACTIVE');
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err?.message || 'WEBCAM / VISION FAILED';
          setStatus('ERROR');
          onErrorRef.current?.(msg);
        }
      }
    };

    setup();

    return () => {
      cancelled = true;
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (mediaStream) {
        mediaStream.getTracks().forEach((track) => track.stop());
      }
      if (faceLandmarker) {
        try {
          faceLandmarker.close();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return (
    <div className={`face-tracker-pip ${isSmiling ? 'is-smiling' : 'is-decaying'}`}>
      <video ref={videoRef} autoPlay playsInline muted className="face-tracker-video" />
      <div className="face-tracker-status">
        {status === 'ACTIVE' ? (isSmiling ? 'SMILE DETECTED' : 'SMILE TO SURVIVE!') : status}
      </div>
    </div>
  );
};

export default FaceTracker;
