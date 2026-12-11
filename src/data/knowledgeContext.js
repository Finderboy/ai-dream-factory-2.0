import { assetCompanyProfile } from './assetStore'

export function describeKnowledge(library) {
  if (!library) return null

  const { name: companyName, introduction: companyIntroduction } = assetCompanyProfile.value
  const { id, name, introduction, sellingPoints, productKeywords, updatedAt } = library
  return { id, name, companyName, companyIntroduction, introduction, sellingPoints, productKeywords, updatedAt }
}
