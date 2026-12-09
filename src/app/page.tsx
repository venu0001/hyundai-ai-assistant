"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import {
  Car, Upload, FileText, Trash2, Send, LogOut,
  CheckCircle2, Loader2, AlertCircle,
} from "lucide-react";

interface BrochureDoc {
  id: string;
  file_name: string;
  vehicle_model: string;
  status: string;
  created_at: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

const STARTER_PROMPTS = [
  "List the key features of the Hyundai Alcazar.",
  "Compare the Hyundai Alcazar and Hyundai Creta across engine, safety, and comfort.",
  "Compare all variants of the Hyundai Alcazar.",
  "Help me choose between the Hyundai i20 and Hyundai Aura for city driving and family trips.",
];

export default function Dashboard() {
  const supabase = createClient();
  const router = useRouter();
  const [docs, setDocs] = useState<BrochureDoc[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [vehicleModel, setVehicleModel] = useState("Alcazar");
  const [uploading, setUploading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Welcome! Upload Hyundai PDF brochures on the left, then ask me for specifications, variant comparisons, cross-model tables, or personalized recommendations.",
    },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);

  const fetchDocs = async () => {
    const { data } = await supabase
      .from("documents")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setDocs(data);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDocs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("vehicleModel", vehicleModel);
    try {
      const res = await fetch("/api/documents/upload", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) alert(data.error || `Upload failed (HTTP ${res.status})`);
    } catch {
      alert("Network error while uploading.");
    }
    setUploading(false);
    setFile(null);
    fetchDocs();
  };

  const handleDelete = async (id: string) => {
    await supabase.from("documents").delete().eq("id", id);
    fetchDocs();
  };

  const sendMessage = async (text?: string) => {
    const question = (text ?? input).trim();
    if (!question || thinking) return;
    const history = messages.slice(1); // skip the welcome message
    setMessages((prev) => [...prev, { role: "user", text: question }]);
    setInput("");
    setThinking(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question, history }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: res.ok ? data.reply : `Error: ${data.error}` },
      ]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", text: "Error: network problem." }]);
    }
    setThinking(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      <header className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg">
            <Car className="w-5 h-5" />
          </div>
          <h1 className="font-bold">Hyundai AI Consultant</h1>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] gap-4 p-4">
        {/* Left: brochure management */}
        <aside className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
          <h2 className="font-semibold">Brochures</h2>
          <select
            value={vehicleModel}
            onChange={(e) => setVehicleModel(e.target.value)}
            className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg"
          >
            {["Alcazar", "Creta", "i20", "Aura", "Venue", "Verna", "Exter", "Tucson"].map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="w-full text-sm text-slate-300"
          />
          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            className="w-full flex items-center justify-center gap-2 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg disabled:opacity-50"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? "Indexing..." : "Upload & Index"}
          </button>

          <ul className="space-y-2">
            {docs.map((d) => (
              <li key={d.id} className="flex items-center gap-2 bg-slate-800 rounded-lg p-2 text-sm">
                <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="truncate">{d.file_name}</p>
                  <p className="text-xs text-slate-400">
                    {d.vehicle_model} · {new Date(d.created_at).toLocaleDateString()}
                  </p>
                </div>
                {d.status === "indexed" && <CheckCircle2 className="w-4 h-4 text-green-400" />}
                {d.status === "processing" && <Loader2 className="w-4 h-4 animate-spin text-yellow-400" />}
                {d.status === "failed" && <AlertCircle className="w-4 h-4 text-red-400" />}
                <span className="text-xs capitalize">{d.status}</span>
                <button onClick={() => handleDelete(d.id)} className="text-slate-400 hover:text-red-400">
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        </aside>

        {/* Right: AI chat */}
        <section className="min-w-0 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col min-h-[70vh]">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[90%] rounded-xl px-4 py-3 text-sm ${
                  m.role === "user" ? "ml-auto bg-blue-600" : "bg-slate-800"
                } [&_table]:w-full [&_table]:my-2 [&_th]:border [&_th]:border-slate-600 [&_th]:px-2 [&_th]:py-1 [&_td]:border [&_td]:border-slate-700 [&_td]:px-2 [&_td]:py-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5`}
              >
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeRaw]}
                  components={{
                    table: ({ children }) => (
                      <div className="overflow-x-auto">
                        <table>{children}</table>
                      </div>
                    ),
                  }}
                >
                  {m.text}
                </ReactMarkdown>
              </div>
            ))}
            {thinking && (
              <div className="flex items-center gap-2 text-slate-400 text-sm">
                <Loader2 className="w-4 h-4 animate-spin" /> Consulting brochures...
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 px-4 pb-2">
            {STARTER_PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => sendMessage(p)}
                className="text-xs bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-full px-3 py-1"
              >
                {p}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex gap-2 p-4 border-t border-slate-800"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about specs, variants, comparisons..."
              className="flex-1 px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={thinking}
              className="px-4 bg-blue-600 hover:bg-blue-500 rounded-lg disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      </main>
    </div>
  );
}