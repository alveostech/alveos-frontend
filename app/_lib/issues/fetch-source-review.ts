import { mockSourceReview } from "./source-review-mock"
import type { IssueDetail, IssueSource, SourceReview } from "./types"

/**
 * What processing `source` produced: the language model's review for a live issue's source, mock data
 * for the others. Async like a real fetch.
 */
export const fetchSourceReview = (issue: IssueDetail, source: IssueSource): Promise<SourceReview> =>
  Promise.resolve(source.review ?? mockSourceReview(issue, source))
