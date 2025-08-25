import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search as SearchIcon, Filter, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TitleCard } from '@/components/TitleCard';
import { useSearch, useCategories, useWatchLater, useToggleWatchLater } from '@/hooks/useApi';
import { Skeleton } from '@/components/ui/skeleton';
import { SearchFilters } from '@/types';
import { useDebounce } from '@/hooks/useDebounce';

const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [filters, setFilters] = useState<SearchFilters>({
    type: (searchParams.get('type') as 'movie' | 'tv') || undefined,
    category: searchParams.get('category') || undefined,
  });
  const [showFilters, setShowFilters] = useState(false);

  const debouncedQuery = useDebounce(query, 300);
  const { data: categories = [] } = useCategories();
  const { data: searchResults = [], isLoading } = useSearch(debouncedQuery, filters);
  const { data: watchLaterVideos = [] } = useWatchLater();
  const toggleWatchLater = useToggleWatchLater();

  // Update URL when search changes
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set('q', debouncedQuery);
    if (filters.type) params.set('type', filters.type);
    if (filters.category) params.set('category', filters.category);
    
    setSearchParams(params);
  }, [debouncedQuery, filters, setSearchParams]);

  const handleWatchNow = (video: any) => {
    navigate(`/watch/${video.id}`);
  };

  const handleDetails = (video: any) => {
    navigate(`/title/${video.id}`);
  };

  const handleWatchLater = async (video: any) => {
    const isInWatchLater = watchLaterVideos.some(v => v.id === video.id);
    try {
      await toggleWatchLater.mutateAsync({
        id: video.id,
        action: isInWatchLater ? 'remove' : 'add'
      });
    } catch (error) {
      console.error('Failed to toggle watch later:', error);
    }
  };

  const updateFilter = (key: keyof SearchFilters, value: string | undefined) => {
    setFilters(prev => ({
      ...prev,
      [key]: value === prev[key] ? undefined : value
    }));
  };

  const clearFilters = () => {
    setFilters({});
  };

  return (
    <div className="min-h-screen pt-8 pb-16">
      <div className="container mx-auto px-4 max-w-7xl">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-6">
            Discover Content
          </h1>

          {/* Search Bar */}
          <div className="relative max-w-2xl">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for movies, TV shows, and more..."
              className="pl-12 pr-12 h-14 text-lg glass bg-glass/50 border-glass-border focus:border-primary focus:shadow-glow-blue transition-all duration-300"
            />
            {query && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8 space-y-4"
        >
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="glass border-glass-border hover:glass-strong"
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
            </Button>
            {(filters.type || filters.category) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="text-muted-foreground hover:text-foreground"
              >
                Clear All
              </Button>
            )}
          </div>

          {/* Filter Options */}
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="glass-strong rounded-lg p-6 space-y-4"
            >
              {/* Type Filter */}
              <div>
                <h3 className="text-sm font-medium text-foreground mb-3">Type</h3>
                <div className="flex flex-wrap gap-2">
                  {['movie', 'tv'].map((type) => (
                    <Badge
                      key={type}
                      variant={filters.type === type ? 'default' : 'secondary'}
                      className="cursor-pointer"
                      onClick={() => updateFilter('type', type as 'movie' | 'tv')}
                    >
                      {type === 'movie' ? 'Movies' : 'TV Shows'}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Category Filter */}
              <div>
                <h3 className="text-sm font-medium text-foreground mb-3">Categories</h3>
                <div className="flex flex-wrap gap-2">
                  {categories.slice(0, 10).map((category) => (
                    <Badge
                      key={category}
                      variant={filters.category === category ? 'default' : 'secondary'}
                      className="cursor-pointer"
                      onClick={() => updateFilter('category', category)}
                    >
                      {category}
                    </Badge>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Results */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          {isLoading ? (
            // Loading skeleton
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="aspect-video-card rounded-lg" />
              ))}
            </div>
          ) : searchResults.length > 0 ? (
            <div>
              <p className="text-muted-foreground mb-6">
                Found {searchResults.length} results
                {query && ` for "${query}"`}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
                {searchResults.map((video) => (
                  <motion.div
                    key={video.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3 }}
                  >
                    <TitleCard
                      video={video}
                      onPlay={handleWatchNow}
                      onDetails={handleDetails}
                      onWatchLater={handleWatchLater}
                      isInWatchLater={watchLaterVideos.some(v => v.id === video.id)}
                    />
                  </motion.div>
                ))}
              </div>
            </div>
          ) : query || filters.type || filters.category ? (
            // No results
            <div className="text-center py-16">
              <SearchIcon className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">No results found</h3>
              <p className="text-muted-foreground">
                Try adjusting your search or filters
              </p>
            </div>
          ) : (
            // Welcome state
            <div className="text-center py-16">
              <SearchIcon className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">
                Discover your next favorite
              </h3>
              <p className="text-muted-foreground">
                Search for movies, TV shows, and more
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default Search;