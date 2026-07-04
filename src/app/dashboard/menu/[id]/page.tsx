import { EditDishPageClient } from './edit-dish-page-client';

// Static export (output: 'export') requires generateStaticParams to return at
// least one entry for a dynamic segment, or the build fails. Real dish ids are
// Firestore document ids fetched client-side and are not known at build time,
// so we pre-render a single placeholder shell; the actual id/content is
// resolved at runtime via useParams() + the Firestore client SDK in
// EditDishPageClient. See README.md "Deployment" for the known tradeoff this
// creates for direct/hard-refresh links to a real dish id.
export async function generateStaticParams() {
  return [{ id: 'placeholder' }];
}

export default function EditDishPage() {
  return <EditDishPageClient />;
}
