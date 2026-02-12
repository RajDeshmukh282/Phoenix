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
        if (Array.isArray(parsed)) {
            setSessions(parsed);
        }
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
      if (existingSession) {
          // Sanitize history: ensure it alternates correctly and ends with model response
          let validHistory = [];
          for (let i = 0; i < existingSession.messages.length - 1; i+=2) {
              if (existingSession.messages[i].role === 'user' && existingSession.messages[i+1]?.role === 'model') {
                  validHistory.push(existingSession.messages[i]);
                  validHistory.push(existingSession.messages[i+1]);
              }
          }
          historyForApi = validHistory;
      } else {
          historyForApi = [];
      }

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
        const errorText = "❌ Failed to get response. (Check API Key or Network)";
        setresultdata(errorText);

        // Add Error Message to Session so it persists
        const errorMessage = { role: 'model', parts: [{ text: errorText }] };
        setSessions((prev) =>
          prev.map((session) =>
            session.id === currentId
              ? { ...session, messages: [...session.messages, errorMessage] }
              : session
          )
        );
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
