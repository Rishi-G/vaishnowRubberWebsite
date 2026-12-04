import { HomeView } from '@/components/site/Views'
import { getPage } from '@/lib/cms'

export default async function Page() {
  const [content, products, company] = await Promise.all([getPage('home'), getPage('products'), getPage('company')])
  return <HomeView content={content} products={products} company={company} />
}
