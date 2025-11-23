import { FormEvent, useEffect, useState } from "react";
import { useWebSocket } from "../../hooks/useWebsocket/useWebsocket";
import { ChatMessage } from "./Chat.types";

function statusLabel(status: string) {
    if (status === "open") return "Conectado";
    if (status === "connecting") return "Conectando...";
    if (status === "closed") return "Desconectado";
    return "Indisponível";
}

export default function Chat() {
    const { status, lastMessage, sendMessage } = useWebSocket();

    const [name, setName] = useState("");
    const [joined, setJoined] = useState(false);
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);

    const addMessage = (msg: Omit<ChatMessage, "id">) => {
        setMessages((prev) => [...prev, { id: Date.now(), ...msg }]);
    };

    // Função para enviar reações rápidas
    const sendReaction = (reaction: "approved" | "rejected") => {
        if (!joined || !sendMessage) return;

        const text = reaction === "approved" ? "✅" : "❌";

        sendMessage(
            JSON.stringify({
                type: "message",
                name,
                text,
            }),
        );
    };

    // Função para adicionar emoji ao input
    const addEmojiToInput = (emoji: string) => {
        setInput((prev) => prev + emoji);
    };

    // Lista de emojis adicionais
    const emojiList = ["😀","😂","😍","😎","👍","👎","🎉","💔"];

    useEffect(() => {
        if (!lastMessage) return;

        try {
            const data = JSON.parse(lastMessage);

            if (data.type === "system") {
                addMessage({
                    text: data.text,
                    self: false,
                    from: null,
                    type: "system",
                });
                return;
            }

            if (data.type === "message") {
                addMessage({
                    text: data.text,
                    self: data.name === name,
                    from: data.name,
                    type: "message",
                });
                return;
            }

            if (data.type === "reaction") {
                addMessage({
                    text: data.reaction === "approved" ? "✅ Aprovado" : "❌ Reprovado",
                    self: data.name === name,
                    from: data.name,
                    type: "reaction",
                });
                return;
            }

            // caso venha algo inesperado
            addMessage({
                text: String(lastMessage),
                self: false,
                from: null,
                type: "system",
            });
        } catch {
            // caso o servidor mande algo que não seja JSON
            addMessage({
                text: lastMessage,
                self: false,
                from: null,
                type: "system",
            });
        }
    }, [lastMessage, name]);

    const handleJoin = (e: FormEvent) => {
        e.preventDefault();
        const trimmed = name.trim();
        if (!trimmed) return;

        setJoined(true);

        sendMessage?.(
            JSON.stringify({
                type: "join",
                name: trimmed,
            })
        );
    };

    const handleSend = (e: FormEvent) => {
        e.preventDefault();
        const text = input.trim();
        if (!text || !joined) return;

        sendMessage?.(
            JSON.stringify({
                type: "message",
                name,
                text,
            })
        );

        setInput("");
    };

    return (
        <div className="row justify-content-center">
            <div className="col-12 col-md-8 col-lg-6">
                <p className="mb-2">
                    <strong>Status WebSocket:</strong> {statusLabel(status)} (
                    <code>ws://localhost:8081</code>)
                </p>

                {!joined ? (
                    <form onSubmit={handleJoin} className="mb-3">
                        <div className="mb-3">
                            <label className="form-label">Seu nome</label>
                            <input
                                className="form-control"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Digite seu nome"
                            />
                        </div>

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={!name.trim() || status !== "open"}
                        >
                            Entrar no chat
                        </button>
                    </form>
                ) : (
                    <>
                        <div className="mb-2 d-flex gap-1">
                            <button type="button" className="btn btn-sm btn-success" onClick={() => sendReaction("approved")}>✅</button>
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => sendReaction("rejected")}>❌</button>
                            <button type="button" className="btn btn-sm btn-light" onClick={() => setShowEmojiPicker(!showEmojiPicker)}>😃</button>
                        </div>

                        {showEmojiPicker && (
                            <div className="mb-2 d-flex flex-wrap gap-1 border p-2 rounded">
                                {emojiList.map((e) => (
                                    <button
                                        key={e}
                                        type="button"
                                        className="btn btn-sm btn-light"
                                        onClick={() => addEmojiToInput(e)}
                                    >
                                        {e}
                                    </button>
                                ))}
                            </div>
                        )}

                        <div
                            className="mb-3 border rounded p-2"
                            style={{ maxHeight: 320, overflowY: "auto" }}
                        >
                            {messages.length === 0 && (
                                <p className="text-muted text-center my-2">
                                    Nenhuma mensagem ainda.
                                </p>
                            )}

                            {messages.map((m) => (
                                <div
                                    key={m.id}
                                    className={
                                        "d-flex mb-2 " +
                                        (m.self ? "justify-content-end" : "justify-content-start")
                                    }
                                >
                                    <div
                                        className={
                                            "px-3 py-2 rounded-3 " +
                                            (m.type === "system"
                                                ? "bg-light text-muted"
                                                : m.type === "reaction"
                                                    ? "bg-warning text-dark"
                                                    : m.self
                                                        ? "bg-primary text-white"
                                                        : "bg-white border")
                                        }
                                    >
                                        <div className="small fw-semibold mb-1">
                                            {m.type === "system"
                                                ? "Sistema"
                                                : m.type === "reaction"
                                                    ? m.from
                                                    : m.self
                                                        ? "Você"
                                                        : m.from ?? "Usuário"}
                                        </div>
                                        <div className="small">{m.text}</div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <form onSubmit={handleSend} className="d-flex gap-2">
                            <input
                                className="form-control"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Digite uma mensagem..."
                            />
                            <button
                                type="submit"
                                className="btn btn-success"
                                disabled={!input.trim() || status !== "open"}
                            >
                                Enviar
                            </button>
                        </form>
                    </>
                )}
            </div>
        </div>
    );
}
