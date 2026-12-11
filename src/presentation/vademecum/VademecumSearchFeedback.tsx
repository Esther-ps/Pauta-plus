import {
  EMPTY_RESULTS_LABEL,
  SEARCH_LOADING_LABEL,
} from './vademecum-content.js';
import { vademecumMessageForCode } from './vademecum-messages.js';

export type VademecumSearchFeedbackProps = {
  loading: boolean;
  empty: boolean;
  errorCode: string | null;
};

export function VademecumSearchFeedback({
  loading,
  empty,
  errorCode,
}: VademecumSearchFeedbackProps) {
  if (loading) {
    return (
      <p className="text-sm text-base-content/80" role="status">
        <span className="loading loading-spinner loading-sm mr-2" aria-hidden="true" />
        {SEARCH_LOADING_LABEL}
      </p>
    );
  }

  if (errorCode) {
    return (
      <div className="alert alert-error text-sm" role="alert">
        <span>{vademecumMessageForCode(errorCode)}</span>
      </div>
    );
  }

  if (empty) {
    return (
      <p className="text-sm text-base-content/80" role="status">
        {EMPTY_RESULTS_LABEL}
      </p>
    );
  }

  return null;
}