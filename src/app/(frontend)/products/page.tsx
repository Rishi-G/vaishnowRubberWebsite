import { redirect } from 'next/navigation'

/** The product list is now the #products section of Home; this keeps old links and bookmarks working. */
export default function Page() {
  redirect('/#products')
}
