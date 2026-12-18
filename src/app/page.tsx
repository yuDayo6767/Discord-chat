"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

// Supabaseと接続
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

type Message = {
  id: number;
  username: string;
  content: string;
  created_at: string;
};

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [username, setUsername] = useState("名無し");
  const [text, setText] = useState("");

  useEffect(() => {
    // 1. 過去のメッセージを取得
    const fetchMessages = async () => {
      const { data } = await supabase
        .from("messages")
        .select("*")
        .order("created_at", { ascending: true });
      if (data) setMessages(data);
    };
    fetchMessages();

    // 2. 新しいメッセージをリアルタイムで受信
    const channel = supabase
      .channel("realtime-messages")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // メッセージ送信処理
  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    await supabase.from("messages").insert([{ username, content: text }]);
    setText("");
  };

  return (
    <div className="flex h-screen bg-[#313338] text-gray-100 font-sans">
      {/* 左サイドバー（チャンネル一覧風） */}
      <div className="w-60 bg-[#2b2d31] p-4 flex flex-col justify-between hidden sm:flex">
        <div>
          <h1 className="font-bold text-lg text-white mb-4 border-b border-gray-700 pb-2">
            友達サーバー
          </h1>
          <div className="bg-[#404249] text-white px-2 py-1.5 rounded font-medium">
            # 雑談チャット
          </div>
        </div>
        <div className="text-xs text-gray-400">
          あなたの名前：
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="mt-1 w-full bg-[#1e1f22] text-white p-1.5 rounded outline-none"
          />
        </div>
      </div>

      {/* メインチャットエリア */}
      <div className="flex-1 flex flex-col">
        {/* ヘッダー */}
        <div className="h-12 border-b border-[#1f2023] flex items-center px-4 font-bold shadow-sm">
          # 雑談チャット
        </div>

        {/* メッセージ一覧 */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className="flex items-start space-x-3">
              <div className="w-10 h-10 rounded-full bg-indigo-500 flex items-center justify-center font-bold shrink-0">
                {msg.username.slice(0, 1)}
              </div>
              <div>
                <div className="flex items-baseline space-x-2">
                  <span className="font-semibold text-white">{msg.username}</span>
                  <span className="text-xs text-gray-400">
                    {new Date(msg.created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="text-gray-200 mt-0.5">{msg.content}</p>
              </div>
            </div>
          ))}
        </div>

        {/* 入力フォーム */}
        <form onSubmit={sendMessage} className="p-4">
          <div className="flex bg-[#383a40] rounded-lg px-4 py-2.5">
            <input
              type="text"
              placeholder="#雑談チャット へメッセージを送信"
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="flex-1 bg-transparent outline-none text-white placeholder-gray-400"
            />
            <button
              type="submit"
              className="ml-2 bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-1 rounded font-medium text-sm"
            >
              送信
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
