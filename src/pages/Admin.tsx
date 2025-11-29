import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Heart, LogOut, Plus, Trash2, Home, Upload, X, Image as ImageIcon } from "lucide-react";
import { format } from "date-fns";

interface Message {
  id: string;
  content: string;
  date: string;
  created_at: string;
  image_url: string | null;
}

interface MessageWithReactions extends Message {
  reactionCount: number;
}

const Admin = () => {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<MessageWithReactions[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [messageDate, setMessageDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [submitting, setSubmitting] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate("/auth");
      } else {
        fetchMessages();
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        navigate("/auth");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  const fetchMessages = async () => {
    try {
      const { data: messagesData, error: messagesError } = await supabase
        .from("messages")
        .select("*")
        .order("date", { ascending: false });

      if (messagesError) throw messagesError;

      // Fetch reaction counts
      const { data: reactionsData, error: reactionsError } = await supabase
        .from("message_reactions")
        .select("message_id");

      if (reactionsError) throw reactionsError;

      const messagesWithReactions = (messagesData || []).map((msg) => ({
        ...msg,
        reactionCount: reactionsData?.filter((r) => r.message_id === msg.id).length || 0,
      }));

      setMessages(messagesWithReactions);
    } catch (error) {
      console.error("Error fetching messages:", error);
      toast.error("Failed to load messages");
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error("Image must be less than 5MB");
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const uploadImage = async (file: File): Promise<string> => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
    const filePath = `${user.id}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("message-images")
      .upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage
      .from("message-images")
      .getPublicUrl(filePath);

    return data.publicUrl;
  };

  const handleAddMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim()) {
      toast.error("Please write a message");
      return;
    }

    setSubmitting(true);
    try {
      let imageUrl: string | null = null;

      if (imageFile) {
        imageUrl = await uploadImage(imageFile);
      }

      const { error } = await supabase.from("messages").insert({
        content: newMessage.trim(),
        date: messageDate,
        user_id: user.id,
        image_url: imageUrl,
      });

      if (error) throw error;

      toast.success("Message added successfully! 💕");
      setNewMessage("");
      setMessageDate(format(new Date(), "yyyy-MM-dd"));
      handleRemoveImage();
      fetchMessages();
    } catch (error: any) {
      console.error("Error adding message:", error);
      toast.error(error.message || "Failed to add message");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMessage = async (id: string, imageUrl: string | null) => {
    try {
      // Delete image from storage if exists
      if (imageUrl) {
        const path = imageUrl.split("/message-images/")[1];
        if (path) {
          await supabase.storage.from("message-images").remove([path]);
        }
      }

      const { error } = await supabase.from("messages").delete().eq("id", id);

      if (error) throw error;

      toast.success("Message deleted");
      fetchMessages();
    } catch (error: any) {
      console.error("Error deleting message:", error);
      toast.error(error.message || "Failed to delete message");
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary to-background">
        <div className="animate-pulse text-muted-foreground">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary to-background">
      <header className="container mx-auto px-4 py-6 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Heart className="w-6 h-6 text-primary fill-primary" />
          <h1 className="text-2xl font-script font-bold text-foreground">Admin Panel</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/")} className="gap-2">
            <Home className="w-4 h-4" />
            Home
          </Button>
          <Button variant="outline" onClick={handleLogout} className="gap-2">
            <LogOut className="w-4 h-4" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 pb-12">
        <div className="max-w-2xl mx-auto space-y-8">
          {/* Add New Message */}
          <Card className="shadow-[var(--shadow-card)] border-border/50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-primary" />
                Add New Message
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddMessage} className="space-y-4">
                <div>
                  <Label htmlFor="date">Date</Label>
                  <Input
                    id="date"
                    type="date"
                    value={messageDate}
                    onChange={(e) => setMessageDate(e.target.value)}
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    placeholder="Write something sweet..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    rows={5}
                    className="mt-1.5 resize-none"
                  />
                </div>
                <div>
                  <Label>Image (optional)</Label>
                  <div className="mt-1.5">
                    {imagePreview ? (
                      <div className="relative">
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="w-full h-48 object-cover rounded-lg"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-2 right-2"
                          onClick={handleRemoveImage}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full gap-2"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Upload className="w-4 h-4" />
                        Upload Image
                      </Button>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageSelect}
                      className="hidden"
                    />
                  </div>
                </div>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full gap-2"
                >
                  <Heart className="w-4 h-4" />
                  {submitting ? "Adding..." : "Add Message"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Existing Messages */}
          <div className="space-y-4">
            <h2 className="text-xl font-semibold text-foreground">All Messages</h2>
            {messages.length === 0 ? (
              <Card className="shadow-sm">
                <CardContent className="py-8 text-center text-muted-foreground">
                  No messages yet. Add your first love note!
                </CardContent>
              </Card>
            ) : (
              messages.map((message) => (
                <Card key={message.id} className="shadow-sm hover:shadow-md transition-shadow overflow-hidden">
                  {message.image_url && (
                    <div className="relative">
                      <img
                        src={message.image_url}
                        alt="Message attachment"
                        className="w-full h-48 object-cover"
                      />
                    </div>
                  )}
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-sm text-muted-foreground">
                            {format(new Date(message.date), "MMMM d, yyyy")}
                          </p>
                          {message.reactionCount > 0 && (
                            <div className="flex items-center gap-1 text-sm text-primary">
                              <Heart className="w-4 h-4 fill-current" />
                              <span>{message.reactionCount}</span>
                            </div>
                          )}
                        </div>
                        <p className="text-card-foreground whitespace-pre-wrap">
                          {message.content}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteMessage(message.id, message.image_url)}
                        className="flex-shrink-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Admin;
