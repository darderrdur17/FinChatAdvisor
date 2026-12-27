import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { chatApi, getErrorMessage } from '../lib/api';
import { colors, Pill, ErrorBanner, styles as ui } from '../components/ui';

const INITIAL_MESSAGE = {
  id: 'welcome',
  text: "Hi, I'm FinBot. Ask me about budgeting, saving, debt, or investing, and I'll help you think it through.",
  isUser: false,
  timestamp: new Date(),
  isAIResponse: false,
};

const QUICK_STARTERS = [
  'How should I start budgeting?',
  "What's an emergency fund?",
  'Explain the 50/30/20 rule',
  'How do I build an emergency fund?',
];

const ChatScreen = () => {
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [suggestions, setSuggestions] = useState(QUICK_STARTERS);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const flatListRef = useRef(null);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 60);
    }
  }, [messages, isLoading]);

  const sendMessage = useCallback(
    async (text) => {
      const trimmed = (text || inputText).trim();
      if (!trimmed || isLoading) return;

      const history = messages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.isUser ? 'user' : 'assistant', content: m.text }));

      const userMessage = {
        id: `u-${Date.now()}`,
        text: trimmed,
        isUser: true,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMessage]);
      setInputText('');
      setIsLoading(true);
      setError(null);

      try {
        const { data } = await chatApi.send(trimmed, history);
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            text: data.response,
            isUser: false,
            timestamp: new Date(data.timestamp || Date.now()),
            isAIResponse: Boolean(data.isAIResponse),
          },
        ]);
        if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
          setSuggestions(data.suggestions.slice(0, 4));
        }
      } catch (err) {
        setError(getErrorMessage(err, 'FinBot could not reply just now.'));
      } finally {
        setIsLoading(false);
      }
    },
    [inputText, isLoading, messages],
  );

  const resetChat = () => {
    setMessages([INITIAL_MESSAGE]);
    setSuggestions(QUICK_STARTERS);
    setError(null);
    setInputText('');
  };

  const renderMessage = ({ item }) => (
    <View style={[styles.messageRow, item.isUser ? styles.userRow : styles.aiRow]}>
      {!item.isUser ? (
        <View style={styles.avatar}>
          <Ionicons name="sparkles" size={16} color="#FFFFFF" />
        </View>
      ) : null}
      <View style={styles.bubbleWrap}>
        <View style={[styles.bubble, item.isUser ? styles.userBubble : styles.aiBubble]}>
          <Text style={[styles.messageText, item.isUser ? styles.userText : styles.aiText]}>
            {item.text}
          </Text>
          <View style={styles.messageMeta}>
            <Text
              style={[styles.timestamp, item.isUser ? styles.userTimestamp : styles.aiTimestamp]}
            >
              {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
            {!item.isUser && item.id !== 'welcome' ? (
              <Pill
                label={item.isAIResponse ? 'AI' : 'Offline guide'}
                tone={item.isAIResponse ? 'primary' : 'neutral'}
              />
            ) : null}
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <View style={styles.statusBar}>
        <View style={styles.statusLeft}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>FinBot</Text>
          <Text style={styles.statusSub}>Educational guidance, not financial advice</Text>
        </View>
        <TouchableOpacity
          onPress={resetChat}
          accessibilityRole="button"
          accessibilityLabel="Reset chat"
          style={styles.resetButton}
        >
          <Ionicons name="refresh-outline" size={18} color={colors.slate} />
        </TouchableOpacity>
      </View>

      {error ? <ErrorBanner message={error} onRetry={() => setError(null)} /> : null}

      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        style={styles.messagesList}
        contentContainerStyle={styles.messagesContainer}
        showsVerticalScrollIndicator={false}
        ListFooterComponent={
          isLoading ? (
            <View style={styles.typingRow}>
              <View style={styles.avatar}>
                <Ionicons name="sparkles" size={16} color="#FFFFFF" />
              </View>
              <View style={styles.typingBubble}>
                <Text style={styles.typingText}>FinBot is thinking...</Text>
              </View>
            </View>
          ) : null
        }
      />

      <View style={styles.suggestionsWrap}>
        <ScrollViewHorizontal
          suggestions={messages.length <= 1 ? QUICK_STARTERS : suggestions}
          onSelect={sendMessage}
        />
      </View>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.textInput}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Ask about budgeting, saving, investing..."
          placeholderTextColor="#64748B"
          accessibilityLabel="Message FinBot"
          accessibilityHint="Type your financial question and send it to FinBot"
          multiline
          maxLength={1000}
          editable={!isLoading}
          onSubmitEditing={() => sendMessage()}
        />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Send message"
          style={[styles.sendButton, (!inputText.trim() || isLoading) && styles.sendButtonDisabled]}
          onPress={() => sendMessage()}
          disabled={!inputText.trim() || isLoading}
        >
          <Ionicons name="arrow-up" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const ScrollViewHorizontal = React.memo(({ suggestions, onSelect }) => {
  if (!suggestions.length) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chipRow}
    >
      {suggestions.map((suggestion) => (
        <TouchableOpacity
          key={suggestion}
          style={styles.chip}
          onPress={() => onSelect(suggestion)}
          accessibilityRole="button"
        >
          <Text style={styles.chipText}>{suggestion}</Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  statusLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success },
  statusText: { fontSize: 14, fontWeight: '700', color: colors.ink },
  statusSub: { fontSize: 11, color: colors.muted, flexShrink: 1 },
  resetButton: { padding: 12, marginRight: -6, marginVertical: -6 },
  messagesList: { flex: 1 },
  messagesContainer: { paddingVertical: 16, paddingHorizontal: 12 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 12, gap: 8 },
  userRow: { justifyContent: 'flex-end' },
  aiRow: { justifyContent: 'flex-start' },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleWrap: { maxWidth: '82%' },
  bubble: { paddingHorizontal: 14, paddingVertical: 11, borderRadius: 18 },
  userBubble: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  aiBubble: { ...ui.card, borderBottomLeftRadius: 4, marginBottom: 0 },
  messageText: { fontSize: 14, lineHeight: 21 },
  userText: { color: '#FFFFFF' },
  aiText: { color: colors.ink },
  messageMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 6,
  },
  timestamp: { fontSize: 10 },
  userTimestamp: { color: 'rgba(255,255,255,0.75)' },
  aiTimestamp: { color: '#64748B' },
  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  typingBubble: {
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  typingText: { fontSize: 13, color: colors.muted, fontStyle: 'italic' },
  suggestionsWrap: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  chipRow: { paddingHorizontal: 14, paddingVertical: 10, gap: 8 },
  chip: {
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  chipText: { fontSize: 12, color: colors.primary, fontWeight: '600' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    maxHeight: 100,
    backgroundColor: colors.background,
    color: colors.ink,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: { backgroundColor: '#CBD5E1' },
});

export default ChatScreen;
