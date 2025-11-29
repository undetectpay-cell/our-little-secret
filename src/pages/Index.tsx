import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Heart, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { toast } from "sonner";

interface Message {
  id: string;
  content: string;
  date: string;
  created_at: string;
  image_url: string | null;
}

interface MessageWithReaction extends Message {
  reactionCount: number;
  userHasReacted: boolean;
}

const Index = () => {
  const [messages, setMessages] = useState<MessageWithReaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [userIp, setUserIp] = useState<string>("");
  const navigate = useNavigate();

  useEffect(() => {
    // Get user's IP address for reaction tracking
    fetch("https://api.ipify.org?format=json")
      .then((res) => res.json())
      .then((data) => setUserIp(data.ip))
      .catch(() => setUserIp("unknown"));

    // Check auth state
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (userIp) {
      fetchMessages();
    }
  }, [userIp]);

  const fetchMessages = async () => {
    try {
      const { data: messagesData, error: messagesError } = await supabase
        .from("messages")
        .select("*")
        .order("date", { ascending: false });

      if (messagesError) throw messagesError;

      // Fetch reaction counts for all messages
      const { data: reactionsData, error: reactionsError } = await supabase
        .from("message_reactions")
        .select("message_id, ip_address");

      if (reactionsError) throw reactionsError;

      // Combine messages with reaction data
      const messagesWithReactions = (messagesData || []).map((msg) => {
        const reactions = reactionsData?.filter((r) => r.message_id === msg.id) || [];
        return {
          ...msg,
          reactionCount: reactions.length,
          userHasReacted: reactions.some((r) => r.ip_address === userIp),
        };
      });

      setMessages(messagesWithReactions);
    } catch (error) {
      console.error("Error fetching messages:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleReaction = async (messageId: string) => {
    const message = messages.find((m) => m.id === messageId);
    if (!message) return;

    try {
      if (message.userHasReacted) {
        // Remove reaction
        const { error } = await supabase
          .from("message_reactions")
          .delete()
          .eq("message_id", messageId)
          .eq("ip_address", userIp);

        if (error) throw error;
        toast.success("Reaction removed");
      } else {
        // Add reaction
        const { error } = await supabase
          .from("message_reactions")
          .insert({ message_id: messageId, ip_address: userIp });

        if (error) throw error;
        toast.success("💕 Reaction added!");
      }

      fetchMessages();
    } catch (error: any) {
      console.error("Error toggling reaction:", error);
      toast.error(error.message || "Failed to update reaction");
    }
  };

  const todayMessage = messages.find(
    (msg) => msg.date === format(new Date(), "yyyy-MM-dd")
  );

  const pastMessages = messages.filter(
    (msg) => msg.date !== format(new Date(), "yyyy-MM-dd")
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary to-background">
      {/* Header */}
      <header className="container mx-auto px-4 py-6 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Heart className="w-6 h-6 text-primary fill-primary animate-pulse" />
          <h1 className="text-2xl font-script font-bold text-foreground">Love Notes</h1>
        </div>
        <div className="flex gap-2">
          <ThemeSwitcher />
          {user && (
            <Button
              variant="outline"
              onClick={() => navigate("/admin")}
            >
              Admin
            </Button>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 pb-12">
        {loading ? (
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="animate-pulse text-muted-foreground">Loading messages...</div>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto space-y-8">
            {/* Today's Message */}
            {todayMessage ? (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="text-center mb-4">
                  <div className="inline-flex items-center gap-2 bg-primary/10 px-4 py-2 rounded-full">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="text-sm font-medium text-primary">Today's Note</span>
                  </div>
                </div>
                <div
                  className="bg-card rounded-3xl p-8 md:p-12 shadow-[var(--shadow-card)] border border-border/50 hover:shadow-[var(--shadow-soft)] transition-all duration-300"
                  style={{ boxShadow: "var(--shadow-card)" }}
                >
                  {todayMessage.image_url && (
                    <div className="mb-6 -mx-8 -mt-8 md:-mx-12 md:-mt-12">
                      <img
                        src={todayMessage.image_url}
                        alt="Message attachment"
                        className="w-full h-64 md:h-80 object-cover rounded-t-3xl"
                      />
                    </div>
                  )}
                  <p className="text-lg md:text-xl leading-relaxed text-card-foreground text-center whitespace-pre-wrap">
                    {todayMessage.content}
                  </p>
                  <div className="mt-6 flex justify-center items-center gap-4">
                    <Button
                      variant={todayMessage.userHasReacted ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleReaction(todayMessage.id)}
                      className="gap-2"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          todayMessage.userHasReacted ? "fill-current" : ""
                        }`}
                      />
                      {todayMessage.reactionCount > 0 && (
                        <span>{todayMessage.reactionCount}</span>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <Heart className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground">No message for today yet...</p>
              </div>
            )}

            {/* Past Messages */}
            {pastMessages.length > 0 && (
              <div className="space-y-6">
                <h2 className="text-2xl font-script text-center text-foreground">
                  Previous Notes
                </h2>
                <div className="space-y-4">
                  {pastMessages.map((message, index) => (
                    <div
                      key={message.id}
                      className="animate-in fade-in slide-in-from-bottom-2 duration-500"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <div className="bg-card/60 backdrop-blur-sm rounded-2xl overflow-hidden shadow-sm border border-border/30 hover:bg-card hover:shadow-md transition-all duration-300">
                        {message.image_url && (
                          <img
                            src={message.image_url}
                            alt="Message attachment"
                            className="w-full h-48 object-cover"
                          />
                        )}
                        <div className="p-6">
                          <div className="flex items-start gap-4">
                            <div className="flex-shrink-0">
                              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                                <Heart className="w-5 h-5 text-primary fill-primary" />
                              </div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm text-muted-foreground mb-2">
                                {format(new Date(message.date), "MMMM d, yyyy")}
                              </p>
                              <p className="text-card-foreground leading-relaxed whitespace-pre-wrap">
                                {message.content}
                              </p>
                              <div className="mt-3 flex items-center gap-2">
                                <Button
                                  variant={message.userHasReacted ? "default" : "ghost"}
                                  size="sm"
                                  onClick={() => handleReaction(message.id)}
                                  className="gap-2 h-8"
                                >
                                  <Heart
                                    className={`w-3 h-3 ${
                                      message.userHasReacted ? "fill-current" : ""
                                    }`}
                                  />
                                  {message.reactionCount > 0 && (
                                    <span className="text-xs">{message.reactionCount}</span>
                                  )}
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;
