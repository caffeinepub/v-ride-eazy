# Specification

## Summary
**Goal:** Allow riders and drivers to use the app without requiring document verification, while keeping document upload and admin review functionality intact.

**Planned changes:**
- Remove document verification requirements from rider and driver account usage (booking and accepting rides)
- Keep document upload UI available for users to submit documents voluntarily
- Maintain admin document viewing, approval, rejection, and deletion capabilities
- Update backend to treat document verification as optional metadata that does not block trip booking or acceptance

**User-visible outcome:** Riders can book rides and drivers can accept rides immediately without waiting for document approval. Users can still upload documents at any time, and admins can review and manage all submitted documents.
