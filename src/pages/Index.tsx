import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { Heart, Calendar, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";

interface Message {
  id: string;
  content: string;
  date: string;
  created_at: string;
}

const Index = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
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
    fetchMessages();
  }, []);

  const fetchMessages = async () => {
    try {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .order("date", { ascending: false });

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error("Error fetching messages:", error);
    } finally {
      setLoading(false);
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
        {user && (
          <Button
            variant="outline"
            onClick={() => navigate("/admin")}
            className="gap-2"
          >
            <Lock className="w-4 h-4" />
            Admin
          </Button>
        )}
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
                  <p className="text-lg md:text-xl leading-relaxed text-card-foreground text-center whitespace-pre-wrap">
                    {todayMessage.content}
                  </p>
                  <div className="mt-6 flex justify-center">
                    <Heart className="w-5 h-5 text-primary fill-primary" />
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
                      <div className="bg-card/60 backdrop-blur-sm rounded-2xl p-6 shadow-sm border border-border/30 hover:bg-card hover:shadow-md transition-all duration-300">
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
