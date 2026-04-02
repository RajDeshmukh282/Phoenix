import React, { useContext, useEffect, useRef } from "react";
import "./Main.css";
import { assets } from "../../assets/assets";
import { context } from "../../context/context";

const Main = () => {
  const {
    input,
    setinput,
    onsent,
    sessions,
    sessionId,
    loading,
    resultdata,
  } = useContext(context);

  const bottomRef = useRef(null);

  const currentSession = sessions.find((s) => s.id === sessionId);

  useEffect(() => {
    if (bottomRef.current) {
        bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [currentSession, resultdata, loading]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && input.trim()) {
      onsent();
    }
  };

  const formatText = (text) => {
    if (!text) return "";
    return text.split("**")
      .map((seg, i) => (i % 2 === 1 ? `<b>${seg}</b>` : seg))
      .join("")
      .split("*").join("<br>");
  };

  return (
    <div className="main">
      <div className="nav">
        <div></div>
        <img src={assets.user_icon} alt="user_icon" />
      </div>

      <div className="main-container">
        {(!currentSession || currentSession.messages.length === 0) ? (
          <>
            <div className="greet">
              <p>
                <span>Hello, User</span>
              </p>
              <p>What can I spark for you today?</p>
            </div>

            <div className="cards">
              {[
                ["Take me on a tour, Phoenix", assets.compass_icon],
                ["Inspire me with something cool", assets.bulb_icon],
                ["What can I build with AI?", assets.message_icon],
                ["Show me how Phoenix codes", assets.code_icon],
              ].map(([text, icon], i) => (
                <div className="card" key={i} onClick={() => onsent(text)}>
                  <p>{text}</p>
                  <img src={icon} alt="icon" />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="result">
            {currentSession.messages.map((msg, index) => {
                if (msg.role === 'user') {
                    return (
                        <div className="result-title" key={index}>
                            <img src={assets.user_icon} alt="user" />
                            <p>{msg.parts[0].text}</p>
                        </div>
                    );
                } else {
                     return (
                        <div className="result-data" key={index}>
                            <img src={assets.gemini_icon} alt="gemini" />
                            <p dangerouslySetInnerHTML={{ __html: formatText(msg.parts[0].text) }}></p>
                        </div>
                    );
                }
            })}

             {loading && (
                 <div className="result-data">
                    <img src={assets.gemini_icon} alt="gemini" />
                    {resultdata ? (
                        <p dangerouslySetInnerHTML={{ __html: resultdata }}></p>
                    ) : (
                        <div className="gemini-loader">
                            <span></span><span></span><span></span>
                        </div>
                    )}
                 </div>
            )}
            <div ref={bottomRef}></div>
          </div>
        )}

        <div className="main-bottom">
          <div className="search-box">
            <input
              type="text"
              placeholder="Enter your prompt..."
              value={input}
              onChange={(e) => setinput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
            <div>
              <img src={assets.gallery_icon} alt="gallery" />
              <img src={assets.mic_icon} alt="mic" />
              <img src={assets.send_icon} alt="send" onClick={() => input.trim() && onsent()} />
            </div>
          </div>

          <div className="bottom-info">
            <p>⚠️ <strong>Phoenix</strong> may generate inaccurate or biased info. Verify critical facts.</p>
            <p>🔐 Your data stays private. Phoenix doesn’t store your chats.</p>
            <p>💡 Use Phoenix responsibly — it's your assistant, not a human expert.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Main;
