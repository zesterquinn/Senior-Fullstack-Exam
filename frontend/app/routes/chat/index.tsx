import { useState, useRef, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Send, Bot, User } from "lucide-react";
import { useRequireAuth } from "~/lib/auth";
import { Button } from "~/components/ui/button";
import { Textarea } from "~/components/ui/textarea";
import { ScrollArea } from "~/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Avatar, AvatarFallback } from "~/components/ui/avatar";
import { Spinner } from "~/components/ui/spinner";
import { Alert, AlertDescription } from "~/components/ui/alert";
import fetchApi, { streamChatApi } from "~/services/api";
import type { AssistantsResponse, Assistant } from "~/types/assistant";
import type { Message } from "~/types/message";

const Chat = () => {
  useRequireAuth();
  const [selectedAssistantId, setSelectedAssistantId] = useState<string>("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Fetch assistants
  const { data: assistantsData, isLoading: assistantsLoading } =
    useQuery<AssistantsResponse>({
      queryKey: ["assistants"],
      queryFn: async () => {
        return await fetchApi("/assistants");
      },
    });

  // Auto-select first assistant if available
  useEffect(() => {
    if (
      assistantsData?.assistants &&
      assistantsData.assistants.length > 0 &&
      !selectedAssistantId
    ) {
      setSelectedAssistantId(assistantsData.assistants[0]._id);
    }
  }, [assistantsData, selectedAssistantId]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Cleanup abort controller on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        200
      )}px`;
    }
  }, [inputValue]);

  const streamChatMessage = async (content: string) => {
    if (!selectedAssistantId) {
      throw new Error("Please select an assistant");
    }

    // Create abort controller for cancellation
    abortControllerRef.current = new AbortController();

    // Add user message immediately
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: "user",
      content: content,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);

    // Create streaming assistant message
    const assistantMessageId = `assistant-${Date.now()}`;
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: "assistant",
      content: "",
      timestamp: new Date(),
      isStreaming: true,
    };
    setMessages((prev) => [...prev, assistantMessage]);

    setIsStreaming(true);

    // Build conversation history (excluding the current messages)
    const conversationHistory = messages
      .filter((msg) => !msg.isStreaming)
      .map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

    await streamChatApi({
      assistantId: selectedAssistantId,
      message: content,
      messages: conversationHistory,
      signal: abortControllerRef.current.signal,
      onChunk: (chunk: string) => {
        // Update streaming message with new chunk
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? {
                ...msg,
                content: msg.content + chunk,
              }
              : msg
          )
        );
      },
      onComplete: (fullResponse: string) => {
        // Mark streaming as complete
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId
              ? {
                ...msg,
                content: fullResponse,
                isStreaming: false,
              }
              : msg
          )
        );
        setIsStreaming(false);
        abortControllerRef.current = null;
      },
      onError: (error: Error) => {
        setIsStreaming(false);

        // Update error message
        if (error.message === "Request cancelled") {
          // User cancelled, remove the streaming message
          setMessages((prev) => prev.filter((msg) => msg.id !== assistantMessageId));
          return;
        }

        const errorMessage: Message = {
          id: assistantMessageId,
          role: "assistant",
          content: `Error: ${error.message || "Failed to send message"}`,
          timestamp: new Date(),
          isStreaming: false,
        };

        // Replace streaming message with error
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === assistantMessageId ? errorMessage : msg
          )
        );
        abortControllerRef.current = null;
      },
    });
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isStreaming) return;
    if (!selectedAssistantId) {
      alert("Please select an assistant first");
      return;
    }

    const messageContent = inputValue.trim();
    setInputValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    await streamChatMessage(messageContent);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const selectedAssistant = assistantsData?.assistants?.find(
    (a) => a._id === selectedAssistantId
  );

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header with Assistant Selector */}
      <div className="border-b bg-card px-4 py-3">
        <div className="container mx-auto max-w-4xl">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-semibold">Chat</h1>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Assistant:</span>
              {assistantsLoading ? (
                <Spinner className="h-4 w-4" />
              ) : (
                <Select
                  value={selectedAssistantId}
                  onValueChange={setSelectedAssistantId}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Select an assistant" />
                  </SelectTrigger>
                  <SelectContent>
                    {assistantsData?.assistants?.length === 0 ? (
                      <SelectItem value="none" disabled>
                        No assistants available
                      </SelectItem>
                    ) : (
                      assistantsData?.assistants?.map((assistant) => (
                        <SelectItem key={assistant._id} value={assistant._id}>
                          {assistant.name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <ScrollArea className="flex-1">
        <div className="container mx-auto max-w-4xl px-4 py-6">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[400px] text-center">
              <div className="rounded-full bg-muted p-4 mb-4">
                <Bot className="h-8 w-8 text-muted-foreground" />
              </div>
              <h2 className="text-2xl font-semibold mb-2">
                {selectedAssistant
                  ? `Chat with ${selectedAssistant.name}`
                  : "Select an assistant to start chatting"}
              </h2>
              <p className="text-muted-foreground max-w-md">
                {selectedAssistant
                  ? selectedAssistant.description ||
                  "Start a conversation by typing a message below."
                  : "Choose an assistant from the dropdown above to begin."}
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-4 ${message.role === "user" ? "justify-end" : "justify-start"
                    }`}
                >
                  {message.role === "assistant" && (
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback className="bg-primary text-primary-foreground">
                        <Bot className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={`flex flex-col gap-1 max-w-[80%] ${message.role === "user" ? "items-end" : "items-start"
                      }`}
                  >
                    <div
                      className={`rounded-2xl px-4 py-3 ${message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                        }`}
                    >
                      <p className="text-sm whitespace-pre-wrap break-words">
                        {message.content}
                        {message.isStreaming && (
                          <span className="inline-block w-2 h-4 ml-1 bg-current animate-pulse" />
                        )}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground px-1">
                      {message.timestamp.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  {message.role === "user" && (
                    <Avatar className="h-8 w-8 shrink-0">
                      <AvatarFallback className="bg-secondary text-secondary-foreground">
                        <User className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="border-t bg-card">
        <div className="container mx-auto max-w-4xl px-4 py-4">
          <div className="flex items-end gap-2">
            <div className="flex-1 relative">
              <Textarea
                ref={textareaRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  selectedAssistantId
                    ? "Type your message... (Press Enter to send, Shift+Enter for new line)"
                    : "Select an assistant to start chatting..."
                }
                disabled={!selectedAssistantId || isStreaming}
                className="min-h-[52px] max-h-[200px] resize-none pr-12"
                rows={1}
              />
            </div>
            <Button
              onClick={handleSend}
              disabled={
                !inputValue.trim() ||
                !selectedAssistantId ||
                isStreaming
              }
              size="icon"
              className="h-[52px] w-[52px] shrink-0"
            >
              {isStreaming ? (
                <Spinner className="h-5 w-5" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </div>
          {!selectedAssistantId && (
            <Alert className="mt-2">
              <AlertDescription>
                Please select an assistant from the dropdown above to start
                chatting.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </div>
    </div>
  );
};

export default Chat;
