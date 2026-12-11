import { GET as getRobots } from '../../app/robots.txt+api';
import { GET as getSitemap } from '../../app/sitemap.xml+api';
import { buildRobotsTxt, buildSitemapXml } from '../../src/lib/seo';

let fetchSpy: jest.SpyInstance;

beforeEach(() => {
  fetchSpy = jest.spyOn(globalThis, 'fetch');
});

afterEach(() => {
  fetchSpy.mockRestore();
});

describe('GET /robots.txt', () => {
  test('text/plain で robots.txt を返し、ホットペッパーを呼ばない', async () => {
    const res = await getRobots();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/^text\/plain\b/);
    expect(await res.text()).toBe(buildRobotsTxt());
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('GET /sitemap.xml', () => {
  test('application/xml で sitemap.xml を返し、ホットペッパーを呼ばない', async () => {
    const res = await getSitemap();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toMatch(/^application\/xml\b/);
    expect(await res.text()).toBe(buildSitemapXml());
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
