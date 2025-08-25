import { useState } from 'react';
import { motion } from 'framer-motion';
import { Send, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useComments, useAddComment } from '@/hooks/useApi';
import { useAuthStore } from '@/store/authStore';
import { Comment } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

interface CommentSectionProps {
  videoId: string;
}

const CommentItem = ({ comment }: { comment: Comment }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="space-y-2 p-4 glass rounded-lg"
  >
    <div className="flex items-center space-x-2">
      <div className="w-8 h-8 rounded-full bg-gradient-accent flex items-center justify-center text-white text-sm font-semibold">
        {comment.user_email.charAt(0).toUpperCase()}
      </div>
      <div>
        <p className="text-sm font-medium text-foreground">{comment.user_email}</p>
        <p className="text-xs text-muted-foreground">
          {new Date(comment.created_at).toLocaleDateString()}
        </p>
      </div>
    </div>
    <p className="text-foreground">{comment.body}</p>
  </motion.div>
);

export const CommentSection = ({ videoId }: CommentSectionProps) => {
  const [newComment, setNewComment] = useState('');
  const { isAuthenticated } = useAuthStore();
  const { data: comments = [], isLoading } = useComments(videoId);
  const addCommentMutation = useAddComment(videoId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    try {
      await addCommentMutation.mutateAsync(newComment);
      setNewComment('');
    } catch (error) {
      console.error('Failed to add comment:', error);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3">
        <MessageCircle className="w-6 h-6 text-accent" />
        <h3 className="text-xl font-semibold text-foreground">
          Comments ({comments.length})
        </h3>
      </div>

      {/* Add Comment Form */}
      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="space-y-4">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Add a comment..."
            className="glass bg-glass/50 border-glass-border focus:border-accent resize-none"
            rows={3}
          />
          <Button
            type="submit"
            disabled={!newComment.trim() || addCommentMutation.isPending}
            className="bg-accent hover:bg-accent/90 text-accent-foreground"
          >
            <Send className="w-4 h-4 mr-2" />
            {addCommentMutation.isPending ? 'Posting...' : 'Post Comment'}
          </Button>
        </form>
      ) : (
        <div className="glass p-4 rounded-lg text-center">
          <p className="text-muted-foreground mb-4">Sign in to leave a comment</p>
          <Button variant="outline" asChild>
            <a href="/login">Sign In</a>
          </Button>
        </div>
      )}

      {/* Comments List */}
      <div className="space-y-4">
        {isLoading ? (
          // Loading skeletons
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="flex items-center space-x-2">
                <Skeleton className="w-8 h-8 rounded-full" />
                <div className="space-y-1">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-3 w-16" />
                </div>
              </div>
              <Skeleton className="h-16 w-full" />
            </div>
          ))
        ) : comments.length > 0 ? (
          comments.map((comment) => (
            <CommentItem key={comment.id} comment={comment} />
          ))
        ) : (
          <div className="text-center py-8">
            <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No comments yet. Be the first to comment!</p>
          </div>
        )}
      </div>
    </div>
  );
};