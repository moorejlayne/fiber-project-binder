import { PageHeader } from '../page-header/PageHeader'
import { StatusMessage } from './StatusMessage'

export const NotFoundPage = () => (
  <>
    <PageHeader title="Page not found" showBackLink />
    <StatusMessage>There is nothing at this address.</StatusMessage>
  </>
)
