import { selectProject } from './project'

describe('selectProject', () => {
  it('uses the hosted project only in the published app', () => {
    expect(selectProject(true).url).to.match(/^https:.*supabase\.co$/)
    expect(selectProject(false).url).to.equal('http://127.0.0.1:54321')
  })
})
