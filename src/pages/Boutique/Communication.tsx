import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, MessageCircle, RefreshCw, Send, Paperclip,
  Image as ImageIcon, Mic, Square, Phone, Video,
  PhoneOff, PhoneIncoming, PhoneCall, X, FileText
} from "lucide-react";
import api from "@/utils/axios";

type Conversation = {
  id: number;
  contact_request_id: number;
  business_id: number;
  client_id: number;
  business_owner_id: number;
  status: string;
  created_at: string;
};

type Attachment = {
  id: number;
  url: string;
  filename: string;
  mime_type: string;
  file_size: number;
};

type Message = {
  id: number;
  conversation_id: number;
  sender_id: number;
  message_type: string;
  content?: string | null;
  created_at: string;
  attachment?: Attachment | null;
};

type Call = {
  id: number;
  caller_id: number;
  receiver_id: number;
  call_type: "audio" | "video";
  status: string;
};

const Communication: React.FC = () => {
  const navigate = useNavigate();
  const { conversationId } = useParams<{ conversationId?: string }>();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selected, setSelected] = useState<number | null>(
    conversationId ? Number(conversationId) : null
  );
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [socketStatus, setSocketStatus] = useState("disconnected");
  const [incomingCall, setIncomingCall] = useState<Call | null>(null);
  const [activeCall, setActiveCall] = useState<Call | null>(null);
  const [callStatus, setCallStatus] = useState("");
  const [recording, setRecording] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const peerRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const pendingOfferRef = useRef<RTCSessionDescriptionInit | null>(null);
  const pendingOfferCallIdRef = useRef<number | null>(null);
  const pendingCandidatesRef = useRef<RTCIceCandidateInit[]>([]);
  const pendingCandidatesCallIdRef = useRef<number | null>(null);
  const serverAcceptedCallIdRef = useRef<number | null>(null);
  const processingOfferCallIdRef = useRef<number | null>(null);
  const processedOfferCallIdRef = useRef<number | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const activeCallRef = useRef<Call | null>(null);
  const incomingCallRef = useRef<Call | null>(null);
  const token = localStorage.getItem("token");

  useEffect(() => {
    activeCallRef.current = activeCall;
  }, [activeCall]);

  useEffect(() => {
    incomingCallRef.current = incomingCall;
  }, [incomingCall]);

  const loadConversations = useCallback(async () => {
    try {
      setError("");
      const response = await api.get("/api/communication/conversations");
      const rows = Array.isArray(response.data) ? response.data : [];
      setConversations(rows);

      if (!selected && rows.length > 0) {
        navigate(`/boutique/communication/${rows[0].id}`, { replace: true });
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Impossible de charger les conversations.");
    } finally {
      setLoading(false);
    }
  }, [navigate, selected]);

  const loadMessages = useCallback(async (id: number) => {
    try {
      const response = await api.get(
        `/api/communication/conversations/${id}/messages`
      );
      setMessages(Array.isArray(response.data) ? response.data : []);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Impossible de charger les messages.");
    }
  }, []);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!conversationId) {
      setSelected(null);
      setMessages([]);
      return;
    }

    const id = Number(conversationId);
    if (!Number.isInteger(id) || id <= 0) {
      setError("Identifiant de conversation invalide.");
      return;
    }

    setSelected(id);
    loadMessages(id);
  }, [conversationId, loadMessages]);

  const closePeer = useCallback(() => {
    if (peerRef.current) {
      peerRef.current.onicecandidate = null;
      peerRef.current.ontrack = null;
      peerRef.current.close();
      peerRef.current = null;
    }

    localStreamRef.current?.getTracks().forEach(track => track.stop());
    localStreamRef.current = null;
    remoteStreamRef.current = null;
    pendingOfferRef.current = null;
    pendingOfferCallIdRef.current = null;
    pendingCandidatesRef.current = [];
    pendingCandidatesCallIdRef.current = null;
    serverAcceptedCallIdRef.current = null;
    processingOfferCallIdRef.current = null;
    processedOfferCallIdRef.current = null;
    activeCallRef.current = null;
    incomingCallRef.current = null;

    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (remoteAudioRef.current) remoteAudioRef.current.srcObject = null;

    setActiveCall(null);
    setIncomingCall(null);
    setCallStatus("");
  }, []);

  const sendSignal = useCallback((
    type: string,
    data: unknown,
    callId: number
  ) => {
    const socket = socketRef.current;

    if (!Number.isInteger(callId) || callId <= 0) {
      console.error("Signal WebRTC ignoré : call_id invalide.");
      return;
    }

    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({
        type,
        call_id: callId,
        data
      }));
    } else {
      console.error("Signal WebRTC non envoyé : WebSocket indisponible.");
    }
  }, []);

  const createPeer = useCallback(async (
    callId: number,
    callType: "audio" | "video"
  ) => {
    // Chaque participant reçoit ses propres identifiants temporaires.
    const iceResponse = await api.get(
      `/api/communication/calls/${callId}/ice-credentials`
    );

    const iceServers = iceResponse.data?.iceServers;

    if (!Array.isArray(iceServers) || iceServers.length === 0) {
      throw new Error("Les paramètres TURN/STUN sont indisponibles.");
    }

    const peer = new RTCPeerConnection({ iceServers });

    peerRef.current = peer;

    localStreamRef.current?.getTracks().forEach(track => {
      peer.addTrack(track, localStreamRef.current!);
    });

    peer.onicecandidate = event => {
      if (event.candidate) {
        sendSignal(
          "webrtc_ice_candidate",
          event.candidate.toJSON(),
          callId
        );
      }
    };

    peer.ontrack = event => {
      const stream = event.streams[0];
      if (stream) {
        remoteStreamRef.current = stream;
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = stream;
          void remoteVideoRef.current.play().catch(() => undefined);
        }

        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = stream;
          void remoteAudioRef.current.play().catch(() => undefined);
        }
      }
    };

    peer.onconnectionstatechange = () => {
      if (peer.connectionState === "connected") {
        setCallStatus("Appel connecté");
      } else if (peer.connectionState === "failed") {
        setCallStatus("Connexion impossible. Un serveur TURN peut être nécessaire.");
      } else if (peer.connectionState === "disconnected") {
        setCallStatus("Connexion interrompue...");
      }
    };

    return peer;
  }, [sendSignal]);

  const getMedia = useCallback(async (callType: "audio" | "video") => {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: callType === "video"
    });

    localStreamRef.current = stream;

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
      localVideoRef.current.muted = true;
      void localVideoRef.current.play().catch(() => undefined);
    }

    return stream;
  }, []);

  const updateCallStatus = useCallback(async (callId: number, status: string) => {
    await api.patch(
      `/api/communication/calls/${callId}/status`,
      null,
      { params: { nouveau_statut: status } }
    );
  }, []);

  const handleSignal = useCallback(async (data: any) => {
    try {
      if (data.type === "incoming_call" && data.call) {
        const currentUserId = Number(localStorage.getItem("user_id"));

        if (currentUserId && Number(data.call.caller_id) === currentUserId) {
          return;
        }

        if (activeCallRef.current?.id === data.call.id) return;

        if (
          incomingCallRef.current &&
          incomingCallRef.current.id !== data.call.id
        ) {
          return;
        }

        incomingCallRef.current = data.call;
        setIncomingCall(data.call);
        return;
      }

      if (data.type === "call_status") {
        const callId = Number(data.call_id);
        const activeId = activeCallRef.current?.id;
        const incomingId = incomingCallRef.current?.id;

        if (
          !Number.isInteger(callId) ||
          (callId !== activeId && callId !== incomingId)
        ) {
          return;
        }

        if (data.status === "accepted") {
          setCallStatus("Appel accepté. Établissement de la connexion...");
        } else if (
          ["rejected", "cancelled", "ended", "missed"].includes(data.status)
        ) {
          const messages: Record<string, string> = {
            rejected: "Appel refusé.",
            cancelled: "Appel annulé.",
            ended: "Appel terminé.",
            missed: "Appel manqué : le participant n'a pas répondu.",
          };

          const message = messages[data.status] || "Appel terminé.";

          closePeer();
          setCallStatus(message);
        }
        return;
      }

      if (
        data.type === "webrtc_offer" ||
        data.type === "webrtc_answer" ||
        data.type === "webrtc_ice_candidate"
      ) {
        const callId = Number(data.call_id);

        if (
          !Number.isInteger(callId) ||
          callId <= 0 ||
          !data.data ||
          typeof data.data !== "object"
        ) {
          return;
        }

        const activeId = activeCallRef.current?.id;
        const incomingId = incomingCallRef.current?.id;

        if (callId !== activeId && callId !== incomingId) {
          return;
        }

        const peer = peerRef.current;

        if (data.type === "webrtc_offer") {
          if (
            !peer ||
            activeId !== callId ||
            serverAcceptedCallIdRef.current !== callId
          ) {
            pendingOfferRef.current = data.data;
            pendingOfferCallIdRef.current = callId;
            return;
          }

          if (
            processingOfferCallIdRef.current === callId ||
            processedOfferCallIdRef.current === callId
          ) {
            return;
          }

          processingOfferCallIdRef.current = callId;

          try {
            await peer.setRemoteDescription(
              new RTCSessionDescription(data.data)
            );

            if (pendingCandidatesCallIdRef.current === callId) {
              for (const candidate of pendingCandidatesRef.current.splice(0)) {
                await peer.addIceCandidate(new RTCIceCandidate(candidate));
              }
              pendingCandidatesCallIdRef.current = null;
            }

            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);
            sendSignal("webrtc_answer", answer, callId);
            processedOfferCallIdRef.current = callId;
          } finally {
            if (processingOfferCallIdRef.current === callId) {
              processingOfferCallIdRef.current = null;
            }
          }
          return;
        }

        if (data.type === "webrtc_answer") {
          if (!peer || activeId !== callId) return;

          await peer.setRemoteDescription(
            new RTCSessionDescription(data.data)
          );

          if (pendingCandidatesCallIdRef.current === callId) {
            for (const candidate of pendingCandidatesRef.current.splice(0)) {
              await peer.addIceCandidate(new RTCIceCandidate(candidate));
            }
            pendingCandidatesCallIdRef.current = null;
          }
          return;
        }

        if (data.type === "webrtc_ice_candidate") {
          if (peer?.remoteDescription && activeId === callId) {
            await peer.addIceCandidate(
              new RTCIceCandidate(data.data)
            );
          } else {
            if (pendingCandidatesCallIdRef.current !== callId) {
              pendingCandidatesRef.current = [];
              pendingCandidatesCallIdRef.current = callId;
            }

            pendingCandidatesRef.current.push(data.data);
          }
          return;
        }
      }

      if (data.type === "new_message" && data.message) {
        setMessages(previous => {
          if (previous.some(item => item.id === data.message.id)) {
            return previous;
          }

          return [...previous, data.message];
        });
      }
    } catch (err) {
      console.error("Erreur signalisation communication :", err);
      setCallStatus("Erreur pendant l'établissement de l'appel.");
    }
  }, [closePeer, sendSignal]);

  useEffect(() => {
    if (!selected || !token) {
      setSocketStatus("disconnected");
      return;
    }

    let stopped = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let attempts = 0;
    let currentSocket: WebSocket | null = null;

    const connect = () => {
      if (stopped) return;

      setSocketStatus(attempts === 0 ? "connecting" : "reconnecting");

      try {
        const base = api.defaults.baseURL || window.location.origin;
        const url = new URL(base, window.location.origin);

        url.pathname = url.pathname.replace(/\/+$/, "");
        if (url.pathname.endsWith("/api")) {
          url.pathname = url.pathname.slice(0, -4);
        }

        url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
        url.pathname = `${url.pathname}/api/communication/ws/${selected}`;

        const socket = new WebSocket(url.toString());
        currentSocket = socket;
        socketRef.current = socket;

        socket.onopen = () => {
          if (stopped) {
            socket.close();
            return;
          }

          socket.send(JSON.stringify({ type: "authenticate", token }));
        };

        socket.onmessage = event => {
          if (stopped || currentSocket !== socket) return;

          try {
            const data = JSON.parse(event.data);

            if (data.type === "participant_connected") {
              attempts = 0;
              setSocketStatus("connected");
              setError("");
            }

            void handleSignal(data);
          } catch {
            // Ignore les événements non exploitables.
          }
        };

        socket.onclose = event => {
          if (currentSocket === socket) currentSocket = null;
          if (socketRef.current === socket) socketRef.current = null;
          if (stopped) return;

          if (event.code === 1008) {
            setSocketStatus("error");
            setError("Accès refusé : vérifiez vos droits sur cette conversation.");
            return;
          }

          if (event.code === 1000) {
            setSocketStatus("disconnected");
            return;
          }

          if (attempts >= 8) {
            setSocketStatus("error");
            setError("Connexion temps réel indisponible. Actualisez la page.");
            return;
          }

          attempts += 1;
          setSocketStatus("reconnecting");
          retryTimer = setTimeout(
            connect,
            Math.min(1000 * (2 ** (attempts - 1)), 15000)
          );
        };

        socket.onerror = () => undefined;
      } catch {
        if (!stopped) {
          attempts += 1;
          setSocketStatus("reconnecting");
          retryTimer = setTimeout(connect, 3000);
        }
      }
    };

    connect();

    return () => {
      stopped = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (currentSocket) currentSocket.close(1000, "Conversation quittée");
      if (socketRef.current === currentSocket) socketRef.current = null;
    };
  }, [selected, token, handleSignal]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    return () => {
      if (recorderRef.current?.state === "recording") {
        recorderRef.current.stop();
      }
      closePeer();
    };
  }, [closePeer]);

  const sendMessage = async (event: React.FormEvent) => {
    event.preventDefault();
    const text = content.trim();
    if (!selected || !text || sending) return;

    setSending(true);
    setError("");

    try {
      const response = await api.post(
        `/api/communication/conversations/${selected}/messages`,
        { content: text }
      );

      const message = response.data as Message;
      setMessages(previous =>
        previous.some(item => item.id === message.id)
          ? previous
          : [...previous, message]
      );
      setContent("");
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Échec de l'envoi du message.");
    } finally {
      setSending(false);
    }
  };

  const uploadFile = async (file: File, type: "image" | "document" | "voice") => {
    if (!selected) return;

    const form = new FormData();
    form.append("file", file);
    form.append("message_type", type);

    try {
      setSending(true);
      const response = await api.post(
        `/api/communication/conversations/${selected}/attachments`,
        form
      );

      const message = response.data as Message;
      setMessages(previous =>
        previous.some(item => item.id === message.id)
          ? previous
          : [...previous, message]
      );
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Échec de l'envoi du fichier.");
    } finally {
      setSending(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";

      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined
      );

      recordedChunksRef.current = [];
      recorderRef.current = recorder;

      recorder.ondataavailable = event => {
        if (event.data.size > 0) recordedChunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: recorder.mimeType || "audio/webm"
        });

        const extension = blob.type.includes("ogg") ? "ogg" : "webm";
        const file = new File(
          [blob],
          `message-vocal-${Date.now()}.${extension}`,
          { type: blob.type }
        );

        stream.getTracks().forEach(track => track.stop());

        if (blob.size > 0) void uploadFile(file, "voice");
        setRecording(false);
      };

      recorder.start();
      setRecording(true);
    } catch {
      setError("Impossible d'accéder au microphone. Vérifiez les autorisations.");
    }
  };

  const stopRecording = () => {
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
  };

  const startCall = async (callType: "audio" | "video") => {
    if (!selected || activeCallRef.current) return;

    let createdCall: Call | null = null;

    try {
      setError("");
      setCallStatus("Préparation de l'appel...");

      if (socketRef.current?.readyState !== WebSocket.OPEN) {
        throw new Error("La connexion temps réel n'est pas établie.");
      }

      const response = await api.post(
        `/api/communication/conversations/${selected}/calls`,
        { call_type: callType }
      );

      createdCall = response.data as Call;

      activeCallRef.current = createdCall;
      setActiveCall(createdCall);

      await getMedia(callType);

      const peer = await createPeer(createdCall.id, callType);
      const offer = await peer.createOffer();

      await peer.setLocalDescription(offer);
      sendSignal("webrtc_offer", offer, createdCall.id);

      setCallStatus("Appel lancé. En attente du correspondant...");
    } catch (err: any) {
      if (createdCall) {
        try {
          await updateCallStatus(createdCall.id, "cancelled");
        } catch (cancelError) {
          console.error("Annulation impossible :", cancelError);
        }
      }

      closePeer();

      setError(
        err?.response?.data?.detail ||
        err?.message ||
        "Impossible de démarrer l'appel. Vérifiez les autorisations."
      );
    }
  };

  const acceptCall = async () => {
    if (!incomingCall) return;

    const call = incomingCall;
    let acceptedOnServer = false;

    try {
      setError("");
      setCallStatus("Activation du microphone et de la caméra...");

      await getMedia(call.call_type);
      await createPeer(call.id, call.call_type);

      activeCallRef.current = {
        ...call,
        status: "accepted"
      };

      setActiveCall({
        ...call,
        status: "accepted"
      });

      await updateCallStatus(call.id, "accepted");

      // Le backend a confirmé l'acceptation.
      acceptedOnServer = true;
      serverAcceptedCallIdRef.current = call.id;

      setIncomingCall(null);

      // Traiter l'offre si elle est arrivée avant l'acceptation.
      const pendingOffer = pendingOfferRef.current;
      const pendingOfferCallId = pendingOfferCallIdRef.current;

      if (
        pendingOffer &&
        pendingOfferCallId === call.id &&
        peerRef.current
      ) {
        pendingOfferRef.current = null;
        pendingOfferCallIdRef.current = null;

        if (
          processingOfferCallIdRef.current !== call.id &&
          processedOfferCallIdRef.current !== call.id
        ) {
          const peer = peerRef.current;
          processingOfferCallIdRef.current = call.id;

          try {
            await peer.setRemoteDescription(
              new RTCSessionDescription(pendingOffer)
            );

            if (pendingCandidatesCallIdRef.current === call.id) {
              for (const candidate of pendingCandidatesRef.current.splice(0)) {
                await peer.addIceCandidate(
                  new RTCIceCandidate(candidate)
                );
              }
              pendingCandidatesCallIdRef.current = null;
            }

            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);
            sendSignal("webrtc_answer", answer, call.id);
            processedOfferCallIdRef.current = call.id;
          } finally {
            if (processingOfferCallIdRef.current === call.id) {
              processingOfferCallIdRef.current = null;
            }
          }
        }
      }

      setCallStatus("Appel accepté. Connexion...");
    } catch (err: any) {
      // Un appel déjà accepté doit être terminé, pas refusé.
      const cleanupStatus = acceptedOnServer ? "ended" : "rejected";

      try {
        await updateCallStatus(call.id, cleanupStatus);
      } catch (statusError) {
        console.error(
          "Impossible de mettre à jour le statut de l'appel :",
          statusError
        );
      }

      closePeer();

      setError(
        err?.response?.data?.detail ||
        err?.message ||
        "Impossible d'accepter l'appel. Vérifiez les autorisations."
      );
    }
  };

  const rejectCall = async () => {
    if (!incomingCall) return;

    try {
      await updateCallStatus(incomingCall.id, "rejected");
      setIncomingCall(null);
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Impossible de refuser l'appel.");
    }
  };

  const endCall = async () => {
    const call = activeCallRef.current || incomingCall;

    try {
      if (call) {
        const status = call.status === "ringing"
          ? (call.caller_id === Number(localStorage.getItem("user_id"))
              ? "cancelled"
              : "rejected")
          : "ended";

        await updateCallStatus(call.id, status);
      }
    } catch (err: any) {
      setError(err?.response?.data?.detail || "Impossible de terminer l'appel.");
    } finally {
      closePeer();
    }
  };

  const toggleMicrophone = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) track.enabled = !track.enabled;
  };

  const toggleCamera = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) track.enabled = !track.enabled;
  };

  const formatSize = (size: number) => {
    if (size < 1024) return `${size} octets`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} Ko`;
    return `${(size / (1024 * 1024)).toFixed(1)} Mo`;
  };

  return (
    <main className="mx-auto flex min-h-[75vh] w-full max-w-7xl flex-col p-3 sm:p-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-black">
            <MessageCircle className="text-sky-700" /> CODE Communication
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Messages, fichiers, notes vocales et appels entre participants autorisés.
          </p>
        </div>

        <button
          onClick={() => navigate("/boutique")}
          className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold"
        >
          <ArrowLeft size={17} /> Retour Boutique
        </button>
      </header>

      {error && (
        <div role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {incomingCall && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4">
          <div>
            <p className="font-bold text-emerald-900">
              <PhoneIncoming className="mr-2 inline" size={18} />
              Appel {incomingCall.call_type === "video" ? "vidéo" : "audio"} entrant
            </p>
            <p className="text-sm text-emerald-800">
              Participant #{incomingCall.caller_id}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={acceptCall}
              className="rounded-xl bg-emerald-700 px-4 py-2 font-bold text-white"
            >
              Accepter
            </button>
            <button
              onClick={rejectCall}
              className="rounded-xl bg-red-600 px-4 py-2 font-bold text-white"
            >
              Refuser
            </button>
          </div>
        </div>
      )}

      <div className="grid min-h-[60vh] flex-1 overflow-hidden rounded-2xl border bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900 md:grid-cols-[300px_1fr]">
        <aside className="border-b dark:border-slate-700 md:border-b-0 md:border-r">
          <div className="flex items-center justify-between border-b p-4 dark:border-slate-700">
            <h2 className="font-bold">Conversations</h2>
            <button
              onClick={loadConversations}
              title="Actualiser"
              className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <RefreshCw size={17} />
            </button>
          </div>

          <div className="max-h-64 overflow-y-auto md:max-h-[60vh]">
            {loading ? (
              <p className="p-4 text-sm text-slate-500">Chargement...</p>
            ) : conversations.length === 0 ? (
              <p className="p-4 text-sm text-slate-500">
                Aucune conversation. Une conversation apparaît après le paiement d'une mise en relation.
              </p>
            ) : conversations.map(item => (
              <button
                key={item.id}
                onClick={() => navigate(`/boutique/communication/${item.id}`)}
                className={`block w-full border-b p-4 text-left dark:border-slate-800 ${
                  selected === item.id
                    ? "bg-sky-50 dark:bg-slate-800"
                    : "hover:bg-slate-50 dark:hover:bg-slate-800"
                }`}
              >
                <span className="block font-bold">Conversation #{item.id}</span>
                <span className="mt-1 block text-xs text-slate-500">
                  Demande de contact #{item.contact_request_id}
                </span>
                <span className="mt-1 block text-xs text-emerald-700">
                  {item.status === "active" ? "Active" : "Fermée"}
                </span>
              </button>
            ))}
          </div>
        </aside>

        <section className="flex min-h-[55vh] min-w-0 flex-col">
          <div className="border-b p-4 dark:border-slate-700">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-bold">
                  {selected ? `Conversation #${selected}` : "Sélectionnez une conversation"}
                </h2>
                <p className="text-xs text-slate-500">
                  Les échanges sont réservés aux participants autorisés.
                </p>
              </div>

              {selected && (
                <div className="flex gap-2">
                  <button
                    onClick={() => void startCall("audio")}
                    disabled={!!activeCall || !!incomingCall}
                    title="Appel audio"
                    className="rounded-xl bg-emerald-100 p-3 text-emerald-800 disabled:opacity-40"
                  >
                    <Phone size={19} />
                  </button>
                  <button
                    onClick={() => void startCall("video")}
                    disabled={!!activeCall || !!incomingCall}
                    title="Appel vidéo"
                    className="rounded-xl bg-sky-100 p-3 text-sky-800 disabled:opacity-40"
                  >
                    <Video size={19} />
                  </button>
                </div>
              )}
            </div>

            <div className="mt-2 flex items-center gap-2 text-xs">
              <span className={`h-2 w-2 rounded-full ${
                socketStatus === "connected" ? "bg-emerald-500" :
                socketStatus === "error" ? "bg-red-500" : "bg-amber-500"
              }`} />
              <span className="text-slate-500">
                {socketStatus === "connected" ? "Connexion temps réel active" :
                 socketStatus === "connecting" ? "Connexion en cours..." :
                 socketStatus === "reconnecting" ? "Reconnexion en cours..." :
                 socketStatus === "error" ? "Connexion indisponible" : "Hors ligne"}
              </span>
            </div>
          </div>

          {(activeCall || callStatus) && (
            <div className="border-b bg-slate-100 p-3 dark:bg-slate-800">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-sm font-bold">
                  <PhoneCall className="mr-2 inline" size={16} />
                  {callStatus || "Appel en cours"}
                </span>
                {activeCall && (
                  <button
                    onClick={() => void endCall()}
                    className="rounded-xl bg-red-600 px-3 py-2 text-sm font-bold text-white"
                  >
                    <PhoneOff className="mr-1 inline" size={16} /> Terminer
                  </button>
                )}
              </div>

              {activeCall?.call_type === "video" && (
                <div className="grid gap-2 sm:grid-cols-2">
                  <video
                    ref={localVideoRef}
                    autoPlay
                    muted
                    playsInline
                    className="max-h-56 w-full rounded-xl bg-black"
                  />
                  <video
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    className="max-h-56 w-full rounded-xl bg-black"
                  />
                </div>
              )}

              {activeCall?.call_type === "audio" && (
                <>
                  <audio
                    ref={remoteAudioRef}
                    autoPlay
                    playsInline
                  />
                  <div className="flex gap-2">
                    <button onClick={toggleMicrophone} className="rounded-lg border px-3 py-2 text-sm">
                      Microphone
                    </button>
                  </div>
                </>
              )}

              {activeCall?.call_type === "video" && (
                <div className="mt-2 flex gap-2">
                  <button onClick={toggleMicrophone} className="rounded-lg border px-3 py-2 text-sm">
                    Microphone
                  </button>
                  <button onClick={toggleCamera} className="rounded-lg border px-3 py-2 text-sm">
                    Caméra
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 dark:bg-slate-950">
            {!selected ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Choisissez une conversation dans la liste.
              </p>
            ) : messages.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">
                Aucun message. Commencez la discussion.
              </p>
            ) : messages.map(message => (
              <article
                key={message.id}
                className="max-w-[90%] rounded-xl border bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <p className="mb-1 text-xs font-bold text-sky-700">
                  Participant #{message.sender_id}
                </p>

                {message.message_type === "image" && message.content && (
                  <a href={message.content} target="_blank" rel="noreferrer">
                    <img
                      src={message.content}
                      alt={message.attachment?.filename || "Image reçue"}
                      className="max-h-72 max-w-full rounded-lg object-contain"
                      loading="lazy"
                    />
                  </a>
                )}

                {message.message_type === "voice" && message.content && (
                  <audio controls preload="metadata" className="max-w-full">
                    <source src={message.content} type={message.attachment?.mime_type || "audio/webm"} />
                  </audio>
                )}

                {message.message_type === "document" && message.content && (
                  <a
                    href={message.content}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 rounded-lg bg-slate-100 p-3 text-sm text-sky-800 dark:bg-slate-800"
                  >
                    <FileText size={22} />
                    <span className="min-w-0 break-all">
                      {message.attachment?.filename || "Ouvrir le document"}
                      {message.attachment && (
                        <small className="block text-slate-500">
                          {formatSize(message.attachment.file_size)}
                        </small>
                      )}
                    </span>
                  </a>
                )}

                {(!message.message_type || message.message_type === "text") && (
                  <p className="whitespace-pre-wrap break-words text-sm">
                    {message.content || ""}
                  </p>
                )}

                <time className="mt-2 block text-right text-[10px] text-slate-400">
                  {new Date(message.created_at).toLocaleString("fr-FR")}
                </time>
              </article>
            ))}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={sendMessage} className="flex flex-wrap items-center gap-2 border-t p-3 dark:border-slate-700">
            <label
              title="Joindre une image"
              className="cursor-pointer rounded-xl border p-3 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ImageIcon size={19} />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={!selected || sending}
                onChange={event => {
                  const file = event.target.files?.[0];
                  if (file) void uploadFile(file, "image");
                  event.currentTarget.value = "";
                }}
              />
            </label>

            <label
              title="Joindre un document"
              className="cursor-pointer rounded-xl border p-3 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Paperclip size={19} />
              <input
                type="file"
                accept=".pdf,.docx,.xlsx,.pptx,.txt"
                className="hidden"
                disabled={!selected || sending}
                onChange={event => {
                  const file = event.target.files?.[0];
                  if (file) void uploadFile(file, "document");
                  event.currentTarget.value = "";
                }}
              />
            </label>

            <button
              type="button"
              title={recording ? "Arrêter l'enregistrement" : "Enregistrer un message vocal"}
              disabled={!selected || sending}
              onClick={recording ? stopRecording : () => void startRecording()}
              className={`rounded-xl border p-3 ${
                recording ? "bg-red-100 text-red-700" : "hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {recording ? <Square size={19} /> : <Mic size={19} />}
            </button>

            <input
              value={content}
              onChange={event => setContent(event.target.value)}
              disabled={!selected || sending}
              maxLength={10000}
              placeholder={selected ? "Écrire un message..." : "Sélectionnez une conversation"}
              className="min-w-0 flex-1 rounded-xl border-slate-300 bg-transparent text-sm dark:border-slate-700"
            />

            <button
              type="submit"
              disabled={!selected || !content.trim() || sending}
              className="inline-flex items-center gap-2 rounded-xl bg-sky-700 px-4 py-3 font-bold text-white disabled:opacity-40"
            >
              <Send size={17} />
              <span className="hidden sm:inline">Envoyer</span>
            </button>
          </form>

          {recording && (
            <p className="bg-red-50 px-4 py-2 text-xs font-semibold text-red-700">
              Enregistrement vocal en cours. Appuyez sur le carré pour terminer et envoyer.
            </p>
          )}
        </section>
      </div>
    </main>
  );
};

export default Communication;
