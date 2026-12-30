import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { useSocket, useSocketEvent } from '../socket.jsx';
import { Button, ErrorMessage } from './ui.jsx';

/** Adds messages without duplicates, in order. */
function merge(current, incoming) {
  const byId = new Map([...current, ...incoming].map((message) => [message.id, message]));
  return [...byId.values()].sort((a, b) => a.id - b.id);
}

export function Chat({ projectId }) {
  const { user } = useAuth();
  const socket = useSocket();
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [text, setText] = useState('');
  const [typingName, setTypingName] = useState(null);
  const [error, setError] = useState(null);
  const listRef = useRef(null);
  const lastTypingSent = useRef(0);
  const lastId = messages.at(-1)?.id;

  async function load(before) {
    try {
      const { data } = await api(`/projects/${projectId}/messages${before ? `?before=${before}` : ''}`);
      setMessages((current) => merge(current, data.items));
      setHasMore(data.hasMore);
      setError(null);
    } catch (failure) {
      setError(failure);
    }
  }

  useEffect(() => { load(); }, [projectId]);
  useSocketEvent('connect', () => load()); // catch up after a lost connection

  useSocketEvent('message:new', (message) => {
    if (message.projectId !== projectId) return;
    setMessages((current) => merge(current, [message]));
    setTypingName(null);
  });
  useSocketEvent('typing', (event) => {
    if (event.projectId === projectId && event.id !== user.id) setTypingName(event.name);
  });

  useEffect(() => {
    if (!typingName) return undefined;
    const timer = setTimeout(() => setTypingName(null), 3000);
    return () => clearTimeout(timer);
  }, [typingName, text]);

  // Scroll down for a new message, but not when older ones are loaded above.
  useEffect(() => {
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [lastId]);

  function handleChange(event) {
    setText(event.target.value);
    // At most one typing event every 2 seconds instead of one per key press.
    if (Date.now() - lastTypingSent.current > 2000) {
      lastTypingSent.current = Date.now();
      socket?.emit('typing', { projectId });
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const body = text.trim();
    if (!body) return;
    try {
      if (!socket?.connected) throw new Error('You are offline. The message was not sent.');
      const reply = await socket.timeout(5000).emitWithAck('message:send', { projectId, body })
        .catch(() => { throw new Error('The server did not confirm the message. Check the chat before sending again.'); });
      if (reply.error) throw new Error(reply.error);
      setText('');
      setError(null);
    } catch (failure) {
      setError(failure);
    }
  }

  return (
    <section className="chat" aria-label="Project chat">
      <h2>Chat</h2>
      <ol ref={listRef} aria-live="polite">
        {hasMore && <li className="load-more"><Button onClick={() => load(messages[0].id)}>Load earlier messages</Button></li>}
        {messages.length === 0 && <li className="meta">No messages yet.</li>}
        {messages.map((message) => (
          <li key={message.id} className={message.author.id === user.id ? 'message own' : 'message'}>
            <strong>{message.author.name}</strong>
            <time dateTime={message.createdAt}>
              {new Date(message.createdAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
            </time>
            <p>{message.body}</p>
          </li>
        ))}
      </ol>
      <p className="typing" role="status">{typingName && `${typingName} is typing…`}</p>
      <ErrorMessage error={error} />
      <form onSubmit={handleSubmit}>
        <input aria-label="Message" placeholder="Write a message" maxLength={1000} autoComplete="off" value={text} onChange={handleChange} />
        <Button type="submit" variant="primary">Send</Button>
      </form>
    </section>
  );
}
