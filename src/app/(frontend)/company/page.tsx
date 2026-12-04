import { redirect } from 'next/navigation'

/** The company profile is now the #company section of Home; this keeps old links and bookmarks working. */
export default function Page() {
  redirect('/#company')
}
