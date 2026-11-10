import { useEffect, useRef, useState } from "react"
import {
  analyzeIssueDraft,
  discardIssueDraft,
  startIssueDraft,
  type IssueDraftFailure,
  type IssueProposal,
} from "@/app/_lib/creation-drafts/issue-drafts"

/**
 * The file picked to fill in New issue, and where it stands: uploading (no draft yet), being read by the
 * model, done, or failed. Once uploaded (`draftId`) it becomes the issue's first source even if reading it failed.
 */
export type SourceFile = {
  file: File
  draftId: number | null
  phase: "uploading" | "analyzing" | "filled" | "failed"
  failure?: IssueDraftFailure
}

/**
 * Drives the file of New issue: picking one starts an issue draft in the department, uploads the file and has
 * the model read it for the type, `onProposal` filling in the form. A new pick, a removal or `drop` throws the
 * previous draft away; `release` forgets it once an issue was created with it.
 */
export const useSourceFile = (onProposal: (proposal: IssueProposal) => void) => {
  const [source, setSource] = useState<SourceFile | null>(null)
  // the pick results belong to: a later pick or a removal makes earlier answers stale
  const pickRef = useRef(0)
  const abortRef = useRef<AbortController | null>(null)
  // the latest: the answer arrives renders later, when the form's type and people may have loaded
  const onProposalRef = useRef(onProposal)
  useEffect(() => {
    onProposalRef.current = onProposal
  })

  const analyze = async(file: File, draftId: number, typeId: number, pick: number) => {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setSource({ file, draftId, phase: "analyzing" })
    const result = await analyzeIssueDraft(draftId, typeId, controller.signal)
    if (!result || pick !== pickRef.current) {
      return
    }
    if ("proposal" in result) {
      onProposalRef.current(result.proposal)
      setSource({ file, draftId, phase: "filled" })
    } else {
      setSource({ file, draftId, phase: "failed", failure: result.failure })
    }
  }

  const drop = () => {
    pickRef.current++
    abortRef.current?.abort()
    if (source?.draftId) {
      discardIssueDraft(source.draftId)
    }
    setSource(null)
  }

  const pick = async(file: File, departmentId: number, typeId: number) => {
    drop()
    const current = pickRef.current
    setSource({ file, draftId: null, phase: "uploading" })
    const draftId = await startIssueDraft(departmentId, file)
    if (current !== pickRef.current) {
      if (draftId) {
        discardIssueDraft(draftId)
      }
      return
    }
    if (!draftId) {
      setSource({ file, draftId: null, phase: "failed", failure: "upload" })
      return
    }
    await analyze(file, draftId, typeId, current)
  }

  /** Reads the file again for another type, e.g. after going back to step 1. */
  const reanalyze = (typeId: number) => {
    if (source?.draftId && source.phase !== "uploading") {
      void analyze(source.file, source.draftId, typeId, pickRef.current)
    }
  }

  const release = () => {
    pickRef.current++
    abortRef.current?.abort()
    setSource(null)
  }

  return { source, pick, drop, reanalyze, release }
}
