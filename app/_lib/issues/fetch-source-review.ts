import { mockSourceReview } from "./source-review-mock"
import type { IssueDetail, IssueSource, SourceReview } from "./types"

/** What processing `source` produced. Reads mock data until the API has it; async like a real fetch. */
export const fetchSourceReview = (issue: IssueDetail, source: IssueSource): Promise<SourceReview> =>
  Promise.resolve(mockSourceReview(issue, source))
