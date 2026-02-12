import { createContext, useState, useEffect } from "react";
import runChat from "../config/gemini.js";

export const context = createContext();

const ContextProvider = (props) => {
  const [input, setinput] = useState("");
  const [loading, setloading] = useState(false);
  const [resultdata, setresultdata] = useState("");
  const [sessions, setSessions] = useState([]);
  const [sessionId, setSessionId] = useState(null);

  // Load from localStorage on mount
  useEffect(() => {
    const savedSessions = localStorage.getItem("chatSessions");
    if (savedSessions) {
      try {
        const parsed = JSON.parse(savedSessions);
        setSessions(parsed);
      } catch (e) {
        console.error("Failed to parse saved sessions", e);
      }
    }
  }, []);

  // Save to localStorage whenever sessions change
  useEffect(() => {
    if (sessions.length > 0) {
      localStorage.setItem("chatSessions", JSON.stringify(sessions));
    }
  }, [sessions]);

  const delayWords = async (words) => {
    for (let i = 0; i < words.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      setresultdata((prev) => prev + words[i] + " ");
    }
  };

  const newchat = () => {
    setSessionId(null);
    setloading(false);
    setresultdata("");
  };

  const loadChat = (id) => {
    setSessionId(id);
    setloading(false);
    setresultdata("");
  };

  const onsent = async (prompt) => {
    const usedPrompt = prompt !== undefined ? prompt : input;
    if (!usedPrompt || !usedPrompt.trim()) return;

    setresultdata("");
    setloading(true);
    setinput("");

    let currentId = sessionId;
    let historyForApi = [];

    const userMessage = { role: 'user', parts: [{ text: usedPrompt }] };

    if (!currentId) {
      currentId = Date.now();
      setSessionId(currentId);
      const newSession = {
        id: currentId,
        title: usedPrompt.length > 18 ? usedPrompt.slice(0, 18) + "..." : usedPrompt,
        messages: [userMessage]
      };
      setSessions((prev) => [newSession, ...prev]);
      historyForApi = [];
    } else {
      // Find existing session to get history
      const existingSession = sessions.find(s => s.id === currentId);
      historyForApi = existingSession ? existingSession.messages : [];

      setSessions((prev) =>
        prev.map((session) =>
          session.id === currentId
            ? { ...session, messages: [...session.messages, userMessage] }
            : session
        )
      );
    }

    try {
        // Map internal history to API format
        const apiHistory = historyForApi.map(msg => ({
            role: msg.role,
            parts: [{ text: msg.parts[0].text }]
        }));

        const response = await runChat(usedPrompt, apiHistory);

        // Format for display
        const formatted = response
          .split("**")
          .map((seg, i) => (i % 2 === 1 ? `<b>${seg}</b>` : seg))
          .join("")
          .split("*").join("<br>");

        const sanitized = formatted.replace(/<script.*?>.*?<\/script>/gi, "");
        const wordArray = sanitized.split(" ");
        await delayWords(wordArray);

        // Add Model Message to Session
        // We store the RAW response in history, but we could also store the formatted one for display
        // to avoid re-formatting every render.
        // Let's store raw. We can format in Main.jsx.

        const modelMessage = { role: 'model', parts: [{ text: response }] };

        setSessions((prev) =>
          prev.map((session) =>
            session.id === currentId
              ? { ...session, messages: [...session.messages, modelMessage] }
              : session
          )
        );

    } catch (error) {
        console.error("Error:", error);
        setresultdata("❌ Failed to get response.");
    } finally {
        setloading(false);
    }
  };

  return (
    <context.Provider
      value={{
        input,
        setinput,
        loading,
        resultdata,
        newchat,
        onsent,
        sessions,
        sessionId,
        loadChat,
      }}
    >
      {props.children}
    </context.Provider>
  );
};

export default ContextProvider;
