import { useState } from "react";
import UploadPdf from "./components/UploadPdf";
import ChatWithDoc from "./components/ChatWithDoc";
import "./App.css";
import { FaRobot } from "react-icons/fa";

function App() {
  const [docId, setDocId] = useState(null);

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">
          <FaRobot className="title-icon" />
          RAG Chatbot Workshop
        </h1>
        <p className="app-subtitle">Interagissez avec vos documents PDF</p>
      </header>

      <main className="app-main">
        <div className="layout-container">
          <div className="left-panel">
            <UploadPdf onUpload={(id) => setDocId(id)} />
          </div>
          
          <div className="right-panel">
            <ChatWithDoc docId={docId} />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;