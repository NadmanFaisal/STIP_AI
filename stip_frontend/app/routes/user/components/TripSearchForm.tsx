import { FiMapPin, FiArrowRight, FiAlertCircle } from "react-icons/fi";
import { Button, Card } from "~/components/ui";

export function TripSearchForm({
  origin,
  destination,
  setOrigin,
  setDestination,
  loading,
  error,
  onSubmit,
}: {
  origin: string;
  destination: string;
  setOrigin: (v: string) => void;
  setDestination: (v: string) => void;
  loading: boolean;
  error: string | null;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <Card padding="lg" className="mb-8">
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Origin */}
          <div className="relative">
            <FiMapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="From (e.g., Centralstationen)"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              disabled={loading}
              className="w-full bg-gray-100 border border-gray-200 rounded-lg pl-10 pr-4 py-3 text-gray-900 placeholder-gray-400 
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                disabled:opacity-50"
            />
          </div>

          {/* Destination */}
          <div className="relative">
            <FiMapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="To (e.g., Kungsportsplatsen)"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              disabled={loading}
              className="w-full bg-gray-100 border border-gray-200 rounded-lg pl-10 pr-4 py-3 text-gray-900 placeholder-gray-400 
                focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                disabled:opacity-50"
            />
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
            <FiAlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={loading}
          leftIcon={<FiArrowRight className="w-4 h-4" />}
        >
          Search Trips
        </Button>
      </form>
    </Card>
  );
}
