from __future__ import annotations
import logging
import time
import uuid
from typing import Optional

from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_openai import AzureChatOpenAI, AzureOpenAIEmbeddings
from langchain_core.runnables import (
    RunnableLambda,
    RunnableParallel,
    RunnablePassthrough,
)
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_pinecone import PineconeVectorStore
from pinecone import Pinecone

from .config import (
    AZURE_OPENAI_API_KEY,
    AZURE_OPENAI_ENDPOINT,
    AZURE_OPENAI_CHAT_DEPLOYMENT,
    AZURE_OPENAI_EMBED_DEPLOYMENT,
    AZURE_OPENAI_API_VERSION,
    OPENAI_TEMPERATURE,

    PINECONE_API_KEY,
    PINECONE_INDEX_NAME,
    PINECONE_NAMESPACE,
    PINECONE_DIMENSION,
)

logger = logging.getLogger(__name__)

# ---------------------------
# Vérification des clés API
# ---------------------------
if not AZURE_OPENAI_API_KEY:
    raise RuntimeError("AZURE_OPENAI_API_KEY not set.")

if not PINECONE_API_KEY:
    raise RuntimeError("PINECONE_API_KEY not set.")

# ---------------------------
# Pinecone
# ---------------------------
pc = Pinecone(api_key=PINECONE_API_KEY)

def _ensure_index():
    existing = [i.name for i in pc.list_indexes()]
    if PINECONE_INDEX_NAME in existing:
        return

    pc.create_index(
        name=PINECONE_INDEX_NAME,
        dimension=PINECONE_DIMENSION,
        metric="cosine",
        spec={"serverless": {"cloud": "aws", "region": "us-east-1"}},
    )

    while True:
        st = pc.describe_index(PINECONE_INDEX_NAME)
        if st.status["ready"]:
            break
        time.sleep(1)

_ensure_index()

# ---------------------------
# Azure OpenAI
# ---------------------------
embeddings = AzureOpenAIEmbeddings(
    azure_endpoint=AZURE_OPENAI_ENDPOINT,
    azure_deployment=AZURE_OPENAI_EMBED_DEPLOYMENT,
    api_key=AZURE_OPENAI_API_KEY,
    api_version=AZURE_OPENAI_API_VERSION,
)

llm = AzureChatOpenAI(
    azure_endpoint=AZURE_OPENAI_ENDPOINT,
    azure_deployment=AZURE_OPENAI_CHAT_DEPLOYMENT,
    api_key=AZURE_OPENAI_API_KEY,
    api_version=AZURE_OPENAI_API_VERSION,
    temperature=OPENAI_TEMPERATURE,
)

text_splitter = RecursiveCharacterTextSplitter(
    chunk_size=1000,
    chunk_overlap=150,
    add_start_index=True,
)

# ---------------------------
# Ingestion PDF
# ---------------------------
def ingest_pdf(file_path: str, doc_id: Optional[str] = None) -> str:
    document_id = doc_id or str(uuid.uuid4())

    loader = PyPDFLoader(file_path)
    pages = loader.load()

    for i, page in enumerate(pages, start=1):
        page.metadata["doc_id"] = document_id
        page.metadata["page_number"] = i

    chunks = text_splitter.split_documents(pages)

    for c in chunks:
        c.metadata["doc_id"] = document_id

    PineconeVectorStore.from_documents(
        documents=chunks,
        embedding=embeddings,
        index_name=PINECONE_INDEX_NAME,
        namespace=PINECONE_NAMESPACE,
    )

    return document_id

# ---------------------------
# Retriever
# ---------------------------
def get_retriever_for_doc(doc_id: str):
    vectorstore = PineconeVectorStore.from_existing_index(
        index_name=PINECONE_INDEX_NAME,
        embedding=embeddings,
        namespace=PINECONE_NAMESPACE,
    )

    return vectorstore.as_retriever(
        search_kwargs={
            "k": 5,
            "filter": {"doc_id": {"$eq": doc_id}},
        }
    )

# ---------------------------
# QA Chain
# ---------------------------
DEFAULT_SYSTEM_PROMPT = (
    "You are an assistant that answers using ONLY the provided context."
)

def _format_docs(docs):
    return "\n\n".join(doc.page_content for doc in docs)

def build_qa_chain(doc_id: str):
    retriever = get_retriever_for_doc(doc_id)

    prompt = ChatPromptTemplate.from_messages([
        ("system", "{system_prompt}"),
        ("human", "Context:\n{context}\n\nQuestion: {question}")
    ])

    answer_chain = (
        {
            "context": retriever | RunnableLambda(_format_docs),
            "question": RunnablePassthrough(),
            "system_prompt": lambda _: DEFAULT_SYSTEM_PROMPT
        }
        | prompt
        | llm
        | StrOutputParser()
    )

    return RunnableParallel(
        answer=answer_chain,
        source_documents=retriever,
    )
