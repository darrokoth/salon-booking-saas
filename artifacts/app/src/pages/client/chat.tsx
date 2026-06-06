import { DashboardLayout } from "@/components/layout";
import {
  useListConversations,
  getListConversationsQueryKey,
  useGetConversationMessages,
  getGetConversationMessagesQueryKey,
  useSendMessage,
  useGetMyProfile,
  getGetMyProfileQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { MessageSquare, Send } from "lucide-react";

export default function ClientChat() {
  const queryClient = useQueryClient();
  const [selectedBizId, setSelectedBizId] = useState<number | null>(null);
  const { data: profile } = useGetMyProfile({ query: { queryKey: getGetMyProfileQueryKey() } });
  const [message, setMessage] = useState("");

  const { data: conversations, isLoading } = useListConversations({
    query: { queryKey: getListConversationsQueryKey() },
  });

  const { data: messages } = useGetConversationMessages(
    selectedBizId as number,
    {
      query: {
        enabled: !!selectedBizId,
        queryKey: getGetConversationMessagesQueryKey(selectedBizId as number),
      },
    },
  );

  const sendMessage = useSendMessage();

  const handleSend = () => {
    if (!message.trim() || !selectedBizId) return;
    sendMessage.mutate(
      { businessId: selectedBizId, data: { content: message.trim() } },
      {
        onSuccess: () => {
          setMessage("");
          queryClient.invalidateQueries({
            queryKey: getGetConversationMessagesQueryKey(selectedBizId),
          });
          queryClient.invalidateQueries({
            queryKey: getListConversationsQueryKey(),
          });
        },
      },
    );
  };

  return (
    <DashboardLayout role="client">
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Messages</h1>
          <p className="text-muted-foreground mt-1">
            Your conversations with businesses.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[600px]">
          <Card className="md:col-span-1 flex flex-col overflow-hidden">
            <CardHeader className="py-3 px-4 border-b">
              <CardTitle className="text-sm">Conversations</CardTitle>
            </CardHeader>
            <ScrollArea className="flex-1">
              {isLoading ? (
                <div className="p-4 space-y-2">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="h-12 bg-muted animate-pulse rounded" />
                  ))}
                </div>
              ) : !conversations?.length ? (
                <div className="flex flex-col items-center justify-center h-40 text-muted-foreground">
                  <MessageSquare className="w-8 h-8 mb-2 opacity-40" />
                  <p className="text-sm">No conversations yet</p>
                </div>
              ) : (
                conversations.map((conv) => (
                  <button
                    key={conv.businessId}
                    onClick={() => setSelectedBizId(conv.businessId!)}
                    className={`w-full text-left p-4 border-b hover:bg-muted/50 transition-colors ${
                      selectedBizId === conv.businessId ? "bg-primary/5" : ""
                    }`}
                    data-testid={`button-conversation-${conv.businessId}`}
                  >
                    <p className="font-medium text-sm truncate">{conv.businessName}</p>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {conv.lastMessage ?? "No messages yet"}
                    </p>
                  </button>
                ))
              )}
            </ScrollArea>
          </Card>

          <Card className="md:col-span-2 flex flex-col overflow-hidden">
            {selectedBizId ? (
              <>
                <CardHeader className="py-3 px-4 border-b">
                  <CardTitle className="text-sm">
                    {conversations?.find((c) => c.businessId === selectedBizId)?.businessName ?? "Chat"}
                  </CardTitle>
                </CardHeader>
                <ScrollArea className="flex-1 p-4">
                  <div className="space-y-3">
                    {(messages ?? []).map((msg) => {
                      const isMine = msg.senderId === profile?.id;
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                          data-testid={`message-${msg.id}`}
                        >
                          <div
                            className={`max-w-[75%] px-3 py-2 rounded-xl text-sm ${
                              isMine
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted"
                            }`}
                          >
                            {msg.content}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </ScrollArea>
                <div className="p-3 border-t flex gap-2">
                  <Input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type a message..."
                    onKeyDown={(e) => e.key === "Enter" && handleSend()}
                    data-testid="input-message"
                  />
                  <Button
                    onClick={handleSend}
                    disabled={!message.trim() || sendMessage.isPending}
                    size="icon"
                    data-testid="button-send-message"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
                <MessageSquare className="w-10 h-10 mb-3 opacity-40" />
                <p>Select a conversation to start chatting</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
