import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Bot, Lightbulb, Loader2, RotateCcw, Send, User } from 'lucide-react';
import toast from 'react-hot-toast';
import { chatApi, getErrorMessage } from '../lib/api';
import { formatTime } from '../lib/format';
import MarkdownLite from '../components/MarkdownLite';

const QUICK_ACTIONS = [
  'Create a budget plan',
  'Emergency fund tips',
  'Investment basics',
  'Improve my credit score',
];

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content:
    "Hi, I'm **FinBot**, your personal finance guide. I can help with budgeting, saving, investing basics, credit and money goals. What would you like to learn about today?",
  timestamp: new Date(),
  suggestions: [
    'Help me create a budget',
    'How do I build an emergency fund?',
    'Investment basics for beginners',
    'How can I improve my credit score?',
  ],
};

const STATUS_META = {
  idle: { dot: 'bg-slate-400', text: 'Ready to help', className: 'text-slate-500' },
  ai: { dot: 'bg-emerald-500', text: 'AI online', className: 'text-emerald-600' },
  offline: { dot: 'bg-amber-500', text: 'Offline guide', className: 'text-amber-600' },
};

const Chat = () => {
  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState('idle');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);
  const nextIdRef = useRef(1);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isLoading]);

  const resizeTextarea = (element) => {
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 140)}px`;
  };

  const sendMessage = async (rawText = input) => {
    const text = String(rawText || '').trim();
    if (!text || isLoading) return;

    const history = messages
      .filter((message) => message.role === 'user' || message.role === 'assistant')
      .slice(-6)
      .map(({ role, content }) => ({ role, content }));

    const userMessage = {
      id: `user-${nextIdRef.current++}`,
      role: 'user',
      content: text,
      timestamp: new Date(),
    };

    setMessages((previous) => [...previous, userMessage]);
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setIsLoading(true);

    try {
      const data = await chatApi.send({
        message: text,
        context: { previousMessages: history, userProfile: {} },
      });

      const botMessage = {
        id: `bot-${nextIdRef.current++}`,
        role: 'assistant',
        content: data.response,
        timestamp: new Date(),
        suggestions: data.suggestions || [],
        expenseCategories: data.expenseCategories || [],
        isAI: Boolean(data.isAIResponse),
      };

      setMessages((previous) => [...previous, botMessage]);
      setStatus(data.isAIResponse ? 'ai' : 'offline');
    } catch (error) {
      setMessages((previous) => [
        ...previous,
        {
          id: `error-${nextIdRef.current++}`,
          role: 'assistant',
          content:
            "I couldn't reach the server just now. Check your connection and try again. In the meantime: tracking your spending for one week is the fastest way to find money to save.",
          timestamp: new Date(),
          isError: true,
        },
      ]);
      setStatus('offline');
      toast.error(getErrorMessage(error, 'Connection issue. Please try again.'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const resetChat = () => {
    setMessages([{ ...WELCOME_MESSAGE, timestamp: new Date() }]);
    setStatus('idle');
    setInput('');
  };

  const statusMeta = STATUS_META[status];

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col lg:h-screen">
      <div className="mx-auto flex h-full w-full max-w-4xl flex-col px-0 sm:px-6 sm:py-4">
        <div className="flex flex-1 flex-col overflow-hidden bg-white sm:rounded-2xl sm:border sm:border-slate-200/80 sm:shadow-card">
          {/* Header */}
          <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5 sm:px-6">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600">
              <Bot className="h-5 w-5 text-white" aria-hidden="true" />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-slate-900">FinBot Assistant</h1>
              <p className="truncate text-xs text-slate-500">Your AI financial guide</p>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <span
                className={`hidden items-center gap-1.5 text-xs font-medium sm:flex ${statusMeta.className}`}
              >
                <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} aria-hidden="true" />
                {statusMeta.text}
              </span>
              <button
                type="button"
                onClick={resetChat}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Start a new conversation"
                title="New conversation"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-6"
            role="log"
            aria-live="polite"
            aria-label="Conversation with FinBot"
          >
            <AnimatePresence initial={false}>
              {messages.map((message) => {
                const isUser = message.role === 'user';
                return (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        isUser
                          ? 'bg-slate-800'
                          : message.isError
                            ? 'bg-rose-500'
                            : 'bg-gradient-to-br from-blue-500 to-violet-600'
                      }`}
                      aria-hidden="true"
                    >
                      {isUser ? (
                        <User className="h-4 w-4 text-white" />
                      ) : (
                        <Bot className="h-4 w-4 text-white" />
                      )}
                    </div>

                    <div
                      className={`max-w-[85%] sm:max-w-[78%] ${isUser ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          isUser
                            ? 'rounded-tr-md bg-blue-600 text-white'
                            : message.isError
                              ? 'rounded-tl-md border border-rose-200 bg-rose-50 text-rose-800'
                              : 'rounded-tl-md border border-slate-200 bg-white text-slate-700 shadow-sm'
                        }`}
                      >
                        {isUser ? (
                          <p className="whitespace-pre-wrap break-words">{message.content}</p>
                        ) : (
                          <MarkdownLite content={message.content} />
                        )}

                        {message.expenseCategories && message.expenseCategories.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] font-medium text-slate-500">Topics:</span>
                            {message.expenseCategories.map((category) => (
                              <span
                                key={category}
                                className="badge bg-blue-50 capitalize text-blue-700"
                              >
                                {category}
                              </span>
                            ))}
                          </div>
                        )}

                        <p
                          className={`mt-2 text-[11px] ${
                            isUser
                              ? 'text-blue-100'
                              : message.isError
                                ? 'text-rose-500'
                                : 'text-slate-400'
                          }`}
                        >
                          {formatTime(message.timestamp)}
                        </p>
                      </div>

                      {!isUser &&
                        message.suggestions &&
                        message.suggestions.length > 0 &&
                        !isLoading && (
                          <div className="mt-3">
                            <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                              <Lightbulb className="h-3 w-3" aria-hidden="true" />
                              Follow-up questions
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {message.suggestions.map((suggestion) => (
                                <button
                                  key={suggestion}
                                  type="button"
                                  onClick={() => sendMessage(suggestion)}
                                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                                >
                                  {suggestion}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {isLoading && (
              <div className="flex items-start gap-3" role="status" aria-label="FinBot is typing">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600">
                  <Bot className="h-4 w-4 text-white" aria-hidden="true" />
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3 shadow-sm">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.3s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.15s]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-slate-400" />
                  <span className="ml-1 text-xs text-slate-500">FinBot is thinking</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          <div className="border-t border-slate-100 bg-white px-4 pb-4 pt-3 sm:px-6">
            <div className="mb-3 flex flex-wrap gap-2">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action}
                  type="button"
                  onClick={() => sendMessage(action)}
                  disabled={isLoading}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {action}
                </button>
              ))}
            </div>

            <div className="flex items-end gap-2">
              <label htmlFor="chat-input" className="sr-only">
                Message FinBot
              </label>
              <textarea
                id="chat-input"
                ref={textareaRef}
                value={input}
                onChange={(event) => {
                  setInput(event.target.value);
                  resizeTextarea(event.target);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Ask about budgeting, saving, investing or credit..."
                rows={1}
                maxLength={1000}
                disabled={isLoading}
                className="input max-h-[140px] min-h-[48px] flex-1 resize-none py-3 scrollbar-thin disabled:bg-slate-50"
              />
              <button
                type="button"
                onClick={() => sendMessage()}
                disabled={!input.trim() || isLoading}
                aria-label="Send message"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                {isLoading ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>

            <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
              <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              FinBot gives educational information, not licensed financial advice. Press Enter to
              send, Shift + Enter for a new line.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chat;
