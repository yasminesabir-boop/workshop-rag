// src/api/api.js
export const uploadPdf = async (file) => {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("http://127.0.0.1:8000/upload-pdf", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    throw new Error("Erreur lors de l'upload PDF");
  }

  return res.json();
};

export const chatWithDoc = async (docId, question) => {
  const res = await fetch("http://127.0.0.1:8000/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ doc_id: docId, question }),
  });

  if (!res.ok) {
    throw new Error("Erreur lors du chat avec le doc");
  }

  return res.json();
};
