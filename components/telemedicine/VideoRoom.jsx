'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Camera,
  HandsetArrowOut,
  Microphone,
  MicrophoneSlash,
  ShieldCheck,
  Video,
} from '@gravity-ui/icons';
import { Button } from '@heroui/react';
import { apiFetch } from '../../lib/api';
import { useSocket } from '../../contexts/SocketContext';
import { ErrorState, LoadingCardsSkeleton } from '../ui/Primitives';

export default function VideoRoom({ appointmentId }) {
  const router = useRouter();
  const { socket, connected } = useSocket();

  const [roomData, setRoomData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [callState, setCallState] = useState('initializing'); // initializing | ready | connecting | connected | ended
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [remotePeer, setRemotePeer] = useState(null);
  const [remoteMedia, setRemoteMedia] = useState({ audioEnabled: true, videoEnabled: true });
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const pcRef = useRef(null);
  const targetSocketRef = useRef(null);

  // Load room authorization & ICE servers
  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch(`/telemedicine/${appointmentId}/room`)
      .then((res) => {
        if (!active) return;
        setRoomData(res.data);
        setCallState('ready');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Unable to authorize consultation room.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [appointmentId]);

  // Call duration timer when connected
  useEffect(() => {
    if (callState !== 'connected') return;
    const timer = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [callState]);

  const cleanupMediaAndPeer = () => {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupMediaAndPeer();
    };
  }, []);

  const createPeerConnection = (targetSocketId, iceServers) => {
    const pc = new RTCPeerConnection({ iceServers });
    targetSocketRef.current = targetSocketId;

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current);
      });
    }

    pc.ontrack = (event) => {
      const [remoteStream] = event.streams;
      if (remoteVideoRef.current && remoteStream) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
      setCallState('connected');
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && socket && targetSocketRef.current) {
        socket.emit('call:ice-candidate', {
          appointmentId,
          targetSocketId: targetSocketRef.current,
          candidate: event.candidate,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setCallState('connected');
      } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
        setCallState('connecting');
      }
    };

    pcRef.current = pc;
    return pc;
  };

  const handleJoinConsultation = async () => {
    if (!socket || !connected || !roomData) {
      setError('Real-time signaling connection is not active yet. Please wait a moment.');
      return;
    }
    setError('');
    setCallState('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
    } catch {
      // Allow audio-only fallback or signaling check if camera is unavailable
      try {
        const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        localStreamRef.current = audioOnly;
        setVideoEnabled(false);
      } catch {
        setError(
          'Camera and microphone permissions were denied or unavailable. Grant browser media access to start the video consultation.'
        );
        setCallState('ready');
        return;
      }
    }

    socket.emit('call:join', { appointmentId });
  };

  useEffect(() => {
    if (!socket || !roomData) return;

    const onJoined = async ({ peers }) => {
      if (peers.length > 0) {
        const peer = peers[0];
        setRemotePeer(peer);
        const pc = createPeerConnection(peer.socketId, roomData.iceServers);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('call:offer', {
          appointmentId,
          targetSocketId: peer.socketId,
          offer,
        });
      }
    };

    const onPeerJoined = (peer) => {
      setRemotePeer(peer);
      targetSocketRef.current = peer.socketId;
    };

    const onOffer = async ({ fromSocketId, fromUser, offer }) => {
      setRemotePeer({ socketId: fromSocketId, ...fromUser });
      const pc = createPeerConnection(fromSocketId, roomData.iceServers);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('call:answer', {
        appointmentId,
        targetSocketId: fromSocketId,
        answer,
      });
    };

    const onAnswer = async ({ answer }) => {
      if (pcRef.current) {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
      }
    };

    const onIceCandidate = async ({ candidate }) => {
      if (pcRef.current && candidate) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {
          // ignore late candidates
        }
      }
    };

    const onPeerMedia = ({ audioEnabled: a, videoEnabled: v }) => {
      setRemoteMedia({ audioEnabled: a, videoEnabled: v });
    };

    const onPeerLeft = () => {
      setRemotePeer(null);
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
      if (pcRef.current) {
        pcRef.current.close();
        pcRef.current = null;
      }
      setCallState('connecting');
    };

    const onCallEnded = () => {
      cleanupMediaAndPeer();
      setCallState('ended');
    };

    const onCallError = ({ message }) => {
      setError(message || 'Consultation access denied.');
      cleanupMediaAndPeer();
      setCallState('ready');
    };

    socket.on('call:joined', onJoined);
    socket.on('call:peer-joined', onPeerJoined);
    socket.on('call:offer', onOffer);
    socket.on('call:answer', onAnswer);
    socket.on('call:ice-candidate', onIceCandidate);
    socket.on('call:peer-media-state', onPeerMedia);
    socket.on('call:peer-left', onPeerLeft);
    socket.on('call:ended', onCallEnded);
    socket.on('call:error', onCallError);

    return () => {
      socket.off('call:joined', onJoined);
      socket.off('call:peer-joined', onPeerJoined);
      socket.off('call:offer', onOffer);
      socket.off('call:answer', onAnswer);
      socket.off('call:ice-candidate', onIceCandidate);
      socket.off('call:peer-media-state', onPeerMedia);
      socket.off('call:peer-left', onPeerLeft);
      socket.off('call:ended', onCallEnded);
      socket.off('call:error', onCallError);
    };
  }, [socket, roomData, appointmentId]);

  const toggleAudio = () => {
    if (!localStreamRef.current) return;
    const next = !audioEnabled;
    localStreamRef.current.getAudioTracks().forEach((t) => {
      t.enabled = next;
    });
    setAudioEnabled(next);
    socket?.emit('call:media-state', {
      appointmentId,
      audioEnabled: next,
      videoEnabled,
    });
  };

  const toggleVideo = () => {
    if (!localStreamRef.current) return;
    const next = !videoEnabled;
    localStreamRef.current.getVideoTracks().forEach((t) => {
      t.enabled = next;
    });
    setVideoEnabled(next);
    socket?.emit('call:media-state', {
      appointmentId,
      audioEnabled,
      videoEnabled: next,
    });
  };

  const handleEndCall = () => {
    socket?.emit('call:end', { appointmentId });
    cleanupMediaAndPeer();
    setCallState('ended');
  };

  const formatDuration = (secs) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <LoadingCardsSkeleton count={2} />
      </div>
    );
  }

  if (error && !roomData) {
    return (
      <div className="max-w-3xl mx-auto p-6 space-y-4">
        <ErrorState message={error} />
        <Button onPress={() => router.push('/dashboard')} variant="secondary">
          Return to Dashboard
        </Button>
      </div>
    );
  }

  const appt = roomData?.appointment;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      {/* Top Consultation Bar */}
      <div className="border-b border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="w-4 h-4 text-teal-400" />
            <span>Authorized Telemedicine Room</span>
            <span>·</span>
            <span className="font-mono-tabular">{appt?.bookingCode}</span>
            {!roomData?.turnConfigured && (
              <>
                <span>·</span>
                <span className="text-amber-300">
                  STUN only (configure TURN_URL for strict corporate NATs)
                </span>
              </>
            )}
          </div>
          <h1 className="text-base font-semibold mt-1">
            {roomData?.participantRole === 'doctor'
              ? `Patient: ${appt?.bookedForName || appt?.patientName}`
              : `Consultation with ${appt?.doctorName}`}
          </h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-xs text-slate-400 block">Connection</span>
            <span className="text-xs font-mono-tabular font-medium text-teal-400">
              {connected ? 'Signaling Ready' : 'Reconnecting...'}
              {callState === 'connected' ? ` · ${formatDuration(elapsedSeconds)}` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Main Video Stage */}
      <div className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 flex flex-col gap-4">
        {error && (
          <div className="bg-red-950/80 border border-red-700 text-red-200 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {callState === 'ended' ? (
          <div className="flex-1 bg-slate-900 border border-slate-800 rounded-xl p-10 flex flex-col items-center justify-center text-center space-y-4">
            <Video className="w-10 h-10 text-teal-400" />
            <h2 className="text-xl font-semibold">Consultation Session Ended</h2>
            <p className="text-sm text-slate-400 max-w-md">
              You may return to your dashboard to review prescriptions, update notes, or submit a
              consultation review.
            </p>
            <Button
              onPress={() =>
                router.push(
                  roomData?.participantRole === 'doctor'
                    ? '/dashboard/doctor?tab=appointments'
                    : '/dashboard/patient?tab=appointments'
                )
              }
              className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-5 py-2.5 text-sm font-medium"
            >
              Return to Dashboard
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1">
            {/* Remote Video */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl relative overflow-hidden min-h-[360px] flex items-center justify-center">
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
              {!remotePeer && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 bg-slate-900/90">
                  <Video className="w-10 h-10 text-slate-500 mb-3" />
                  <p className="text-sm font-medium text-slate-200">
                    {callState === 'ready'
                      ? 'Click "Start / Join Consultation" below to connect your camera and microphone.'
                      : 'Waiting for the other participant to join this room...'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Scheduled: {appt?.appointmentDate} at {appt?.slotTime}
                  </p>
                </div>
              )}
              {remotePeer && (
                <div className="absolute bottom-3 left-3 bg-slate-950/80 border border-slate-700 px-3 py-1.5 rounded-md text-xs text-slate-200">
                  {remotePeer.name} {!remoteMedia.audioEnabled ? '(Muted)' : ''}
                </div>
              )}
            </div>

            {/* Local Self Preview & Consultation Info */}
            <div className="flex flex-col gap-4">
              <div className="bg-slate-900 border border-slate-800 rounded-xl relative overflow-hidden aspect-video flex items-center justify-center">
                <video
                  ref={localVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-2 left-2 bg-slate-950/80 px-2 py-1 rounded text-[11px] text-slate-300">
                  You ({roomData?.participantRole})
                </span>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2 text-sm">
                <h3 className="font-semibold text-slate-200">Consultation Brief</h3>
                <p className="text-xs text-slate-400">
                  Reason: <span className="text-slate-200">{appt?.reasonForVisit}</span>
                </p>
                {appt?.symptoms && (
                  <p className="text-xs text-slate-400">
                    Symptoms: <span className="text-slate-200">{appt.symptoms}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Controls Bar */}
        {callState !== 'ended' && (
          <div className="bg-slate-900 border border-slate-800 rounded-xl px-6 py-4 flex flex-wrap items-center justify-center gap-3">
            {callState === 'ready' ? (
              <Button
                onPress={handleJoinConsultation}
                className="bg-teal-600 hover:bg-teal-700 text-white rounded-lg px-6 py-2.5 text-sm font-medium inline-flex items-center gap-2"
              >
                <Video className="w-4 h-4" />
                <span>Start / Join Consultation</span>
              </Button>
            ) : (
              <>
                <Button
                  onPress={toggleAudio}
                  className={`rounded-lg px-4 py-2.5 text-sm font-medium inline-flex items-center gap-2 ${
                    audioEnabled
                      ? 'bg-slate-800 hover:bg-slate-700 text-white'
                      : 'bg-red-700 hover:bg-red-800 text-white'
                  }`}
                >
                  {audioEnabled ? (
                    <Microphone className="w-4 h-4" />
                  ) : (
                    <MicrophoneSlash className="w-4 h-4" />
                  )}
                  <span>{audioEnabled ? 'Mute Mic' : 'Unmute Mic'}</span>
                </Button>

                <Button
                  onPress={toggleVideo}
                  className={`rounded-lg px-4 py-2.5 text-sm font-medium inline-flex items-center gap-2 ${
                    videoEnabled
                      ? 'bg-slate-800 hover:bg-slate-700 text-white'
                      : 'bg-red-700 hover:bg-red-800 text-white'
                  }`}
                >
                  <Camera className="w-4 h-4" />
                  <span>{videoEnabled ? 'Stop Camera' : 'Enable Camera'}</span>
                </Button>

                <Button
                  onPress={handleEndCall}
                  className="bg-red-600 hover:bg-red-700 text-white rounded-lg px-5 py-2.5 text-sm font-medium inline-flex items-center gap-2"
                >
                  <HandsetArrowOut className="w-4 h-4" />
                  <span>End Call</span>
                </Button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
