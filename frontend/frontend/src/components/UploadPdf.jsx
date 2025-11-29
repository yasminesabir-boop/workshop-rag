import { useState } from "react";
import { uploadPdf } from "../api/api";
import "../style/UploadPdf.css";
import { FaFilePdf, FaFolderOpen, FaUpload, FaExclamationTriangle, FaLightbulb } from "react-icons/fa";
import { ImSpinner8 } from "react-icons/im";

export default function UploadPdf({ onUpload }) {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const files = e.dataTransfer.files;
    if (files && files[0] && files[0].type === "application/pdf") {
      setFile(files[0]);
      setError("");
    } else {
      setError("Veuillez déposer un fichier PDF valide");
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile && selectedFile.type === "application/pdf") {
      setFile(selectedFile);
      setError("");
    } else {
      setError("Veuillez sélectionner un fichier PDF valide");
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const res = await uploadPdf(file);
      onUpload(res.doc_id);
    } catch (err) {
      console.error(err);
      setError("Erreur lors de l'upload du PDF. Vérifiez votre connexion Azure.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="upload-container">
      <div className="upload-header">
        <div className="upload-icon">
          <FaFilePdf />
        </div>
        <h2 className="upload-title">Uploader un PDF</h2>
        <p className="upload-description">
          Téléchargez votre document pour commencer à chatter
        </p>
      </div>

      <div 
        className={`upload-area ${dragActive ? "upload-area--active" : ""} ${file ? "upload-area--has-file" : ""}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          id="file-upload"
          className="upload-input"
          accept=".pdf"
          onChange={handleFileChange}
        />
        <label htmlFor="file-upload" className="upload-label">
          <div className="upload-placeholder">
            <div className="upload-placeholder-icon">
              <FaFolderOpen />
            </div>
            <div className="upload-placeholder-text">
              {file ? (
                <>
                  <strong>Fichier sélectionné :</strong>
                  <br />
                  {file.name}
                </>
              ) : (
                <>
                  <strong>Cliquez pour sélectionner</strong>
                  <br />
                  ou glissez-déposez votre PDF ici
                </>
              )}
            </div>
          </div>
        </label>
      </div>

      <button 
        className="upload-button"
        onClick={handleUpload} 
        disabled={loading || !file}
      >
        {loading ? (
          <>
            <ImSpinner8 className="upload-spinner" />
            Upload en cours...
          </>
        ) : (
          <>
            <FaUpload className="upload-button-icon" />
            Uploader le PDF
          </>
        )}
      </button>

      {error && (
        <div className="upload-error">
          <FaExclamationTriangle className="error-icon" />
          {error}
        </div>
      )}

      <div className="upload-info">
        <h4>
          <FaLightbulb className="info-icon" />
          Comment ça marche ?
        </h4>
        <ol>
          <li>Uploader votre document PDF</li>
          <li>Le système traite le contenu</li>
          <li>Posez vos questions dans le chat</li>
          <li>Obtenez des réponses basées sur votre document</li>
        </ol>
      </div>
    </div>
  );
}