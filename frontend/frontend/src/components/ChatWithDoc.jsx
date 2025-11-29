import { useState, useRef, useEffect } from "react";
import { chatWithDoc } from "../api/api";
import "../style/ChatWithDoc.css";
import { FaComments, FaUser, FaRobot, FaPaperPlane } from "react-icons/fa";
import { ImSpinner8 } from "react-icons/im";

export default function ChatWithDoc({ docId }) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!question.trim() || !docId) return;

    const userMessage = { role: "user", content: question.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setLoading(true);
    setQuestion("");

    try {
      const res = await chatWithDoc(docId, question);
      setMessages([...newMessages, { role: "bot", content: res.answer }]);
    } catch (err) {
      console.error(err);
      setMessages([...newMessages, { 
        role: "bot", 
        content: "Désolé, une erreur s'est produite. Vérifiez que votre API Azure est active." 
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="chat-icon">
          <FaComments />
        </div>
        <div>
          <h2 className="chat-title">Chat avec le document</h2>
          <p className="chat-subtitle">
            {docId ? "Posez vos questions sur le document uploadé" : "Uploader un PDF pour commencer"}
          </p>
        </div>
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-welcome">
            <div className="welcome-icon">
              <FaComments />
            </div>
            <h3>Prêt à discuter !</h3>
            <p>Uploader un PDF à gauche pour commencer la conversation.</p>
          </div>
        ) : (
          messages.map((message, index) => (
            <div
              key={index}
              className={`message ${message.role === "user" ? "message--user" : "message--bot"}`}
            >
              <div className="message-avatar">
                {message.role === "user" ? <FaUser /> : <FaRobot />}
              </div>
              <div className="message-content">
                <div className="message-text">{message.content}</div>
              </div>
            </div>
          ))
        )}
        
        {loading && (
          <div className="message message--bot">
            <div className="message-avatar">
              <FaRobot />
            </div>
            <div className="message-content">
              <div className="typing-indicator">
                <ImSpinner8 className="typing-spinner" />
                <span>Le bot réfléchit...</span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-container">
        <div className="chat-input-wrapper">
          <input
            type="text"
            className="chat-input"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder={docId ? "Posez votre question ici..." : "Uploader un PDF d'abord"}
            disabled={!docId || loading}
          />
          <button 
            className="chat-send-button"
            onClick={handleSend}
            disabled={!docId || !question.trim() || loading}
          >
            <FaPaperPlane className="send-icon" />
          </button>
        </div>
      </div>
    </div>
  );
}