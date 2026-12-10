import { HomeView } from '@/components/site/Views'
import { getPage } from '@/lib/cms'

export default async function Page() {
  const [content, company] = await Promise.all([getPage('home'), getPage('company')])
  return <HomeView content={content} company={company} />
}
