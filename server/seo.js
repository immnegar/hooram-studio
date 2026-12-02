const CANONICAL_ORIGIN = 'https://hooramstudio.ir';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function resolveSiteOrigin(req) {
  const host = (req.get('host') || '').toLowerCase();
  if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    return `${protocol}://${host}`;
  }
  return CANONICAL_ORIGIN;
}

export function buildRobotsTxt(origin = CANONICAL_ORIGIN) {
  return `User-agent: *
Allow: /
Disallow: /admin
Disallow: /admin/
Disallow: /api/

User-agent: Googlebot-Image
Allow: /
Allow: /favicon*
Allow: /images/
Allow: /uploads/

Sitemap: ${origin}/sitemap.xml
`;
}

export function buildSitemapXml(origin = CANONICAL_ORIGIN, db = null) {
  const now = new Date().toISOString().slice(0, 10);
  const portfolio = db?.portfolio || [];

  const staticUrls = [
    { loc: '/', priority: '1.0', changefreq: 'daily', lastmod: now },
    { loc: '/services', priority: '0.9', changefreq: 'weekly', lastmod: now },
    { loc: '/portfolio', priority: '0.9', changefreq: 'daily', lastmod: now },
    { loc: '/process', priority: '0.7', changefreq: 'monthly', lastmod: now },
    { loc: '/about', priority: '0.7', changefreq: 'monthly', lastmod: now },
    { loc: '/contact', priority: '0.8', changefreq: 'monthly', lastmod: now },
  ];

  const projectUrls = portfolio
    .filter((p) => p && p.slug)
    .map((p) => ({
      loc: `/portfolio/${encodeURIComponent(p.slug)}`,
      priority: p.featured ? '0.8' : '0.7',
      changefreq: 'weekly',
      lastmod: (p.updatedAt || p.createdAt || now).slice(0, 10),
    }));

  const allUrls = [...staticUrls, ...projectUrls];

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (u) => `  <url>
    <loc>${escapeHtml(origin + u.loc)}</loc>
    <lastmod>${escapeHtml(u.lastmod)}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
}

function buildRouteMeta(reqPath, db) {
  const cleanPath = reqPath === '/' ? '/' : reqPath.replace(/\/+$/, '');
  const portfolio = db?.portfolio || [];
  const services = db?.services || [];

  const navHtml = `
    <header>
      <nav aria-label="منوی اصلی">
        <a href="/">استودیو تبلیغاتی هورام</a> |
        <a href="/services">خدمات</a> |
        <a href="/portfolio">نمونه‌کارها</a> |
        <a href="/process">فرآیند کار</a> |
        <a href="/about">درباره ما</a> |
        <a href="/contact">تماس و ثبت سفارش</a>
      </nav>
    </header>
  `;

  if (cleanPath.startsWith('/admin')) {
    return {
      status: 200,
      title: 'پنل مدیریت | استودیو تبلیغاتی هورام',
      description: 'بخش مدیریت استودیو تبلیغاتی هورام',
      canonical: `${CANONICAL_ORIGIN}${cleanPath}`,
      robots: 'noindex, nofollow',
      ogType: 'website',
      ogImage: `${CANONICAL_ORIGIN}/images/hero-poster.jpg`,
      bodyHtml: '<main><h1>پنل مدیریت استودیو تبلیغاتی هورام</h1></main>',
    };
  }

  if (cleanPath === '/') {
    const featuredLinks = portfolio
      .slice(0, 8)
      .map(
        (p) =>
          `<li><a href="/portfolio/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a> - ${escapeHtml(p.summary || '')}</li>`
      )
      .join('\n');

    return {
      status: 200,
      title: 'استودیو تبلیغاتی هورام | تیزر تبلیغاتی هوش مصنوعی و طراحی وب‌سایت',
      description:
        'استودیو تبلیغاتی هورام؛ خلق فیلم‌ها و تیزرهای تبلیغاتی سینمایی با هوش مصنوعی، ویدیوهای تجاری معرفی محصول و طراحی وب‌سایت‌های مدرن برای برندهای پیشرو.',
      canonical: `${CANONICAL_ORIGIN}/`,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
      ogImage: `${CANONICAL_ORIGIN}/images/hero-poster.jpg`,
      bodyHtml: `
        ${navHtml}
        <main>
          <h1>استودیو تبلیغاتی هورام | تولید فیلم‌های تبلیغاتی هوش مصنوعی و طراحی وب‌سایت</h1>
          <p>خلق تیزرهای تبلیغاتی سینمایی با هوش مصنوعی، ویدیوهای تجاری معرفی محصول و طراحی و توسعه وب‌سایت‌های مدرن برای برندهای پیشرو در ایران.</p>
          <section>
            <h2>خدمات استودیو هورام</h2>
            <ul>${services.map((s) => `<li><strong>${escapeHtml(s.title)}</strong>: ${escapeHtml(s.shortDescription)}</li>`).join('')}</ul>
          </section>
          <section>
            <h2>نمونه‌کارهای منتخب</h2>
            <ul>${featuredLinks}</ul>
          </section>
        </main>
      `,
    };
  }

  if (cleanPath === '/services') {
    return {
      status: 200,
      title: 'خدمات تخصصی استودیو تبلیغاتی هورام | تولید تیزر ویدیویی و طراحی وب‌سایت',
      description:
        'ارائه تخصصی خدمات تولید فیلم و تیزرهای تبلیغاتی سینمایی با هوش مصنوعی، طراحی و توسعه پلتفرم و سایت‌های شرکتی، و اجرای کمپین‌های تبلیغاتی ۳۶۰ درجه در استودیو هورام.',
      canonical: `${CANONICAL_ORIGIN}/services`,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
      ogImage: `${CANONICAL_ORIGIN}/images/hero-poster.jpg`,
      bodyHtml: `
        ${navHtml}
        <main>
          <h1>خدمات تخصصی استودیو تبلیغاتی هورام</h1>
          <p>دو دپارتمان تخصصی تولید فیلم و ویدئوی تبلیغاتی و طراحی و توسعه وب‌سایت در خدمت رشد برند شما.</p>
          <ul>${services.map((s) => `<li><h2>${escapeHtml(s.title)}</h2><p>${escapeHtml(s.shortDescription)}</p></li>`).join('')}</ul>
        </main>
      `,
    };
  }

  if (cleanPath === '/portfolio') {
    return {
      status: 200,
      title: 'گالری پروژه‌ها و نمونه‌کارهای تبلیغاتی | استودیو هورام',
      description:
        'مشاهده نمونه‌کارهای فیلم‌های تبلیغاتی تجاری، تیزرهای محصول با هوش مصنوعی، طراحی وب‌سایت‌های مدرن و کمپین‌های خلاقانه استودیو تبلیغاتی هورام.',
      canonical: `${CANONICAL_ORIGIN}/portfolio`,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
      ogImage: `${CANONICAL_ORIGIN}/images/hero-poster.jpg`,
      bodyHtml: `
        ${navHtml}
        <main>
          <h1>ویترین پروژه‌های استودیو تبلیغاتی هورام</h1>
          <p>مروری بر فیلم‌های تبلیغاتی، تیزرهای معرفی محصول، کمپین‌ها و وب‌سایت‌های طراحی شده در استودیو هورام.</p>
          <ul>${portfolio
            .map(
              (p) =>
                `<li><a href="/portfolio/${escapeHtml(p.slug)}"><h2>${escapeHtml(p.title)}</h2></a><p>${escapeHtml(p.summary || '')}</p></li>`
            )
            .join('')}</ul>
        </main>
      `,
    };
  }

  if (cleanPath.startsWith('/portfolio/')) {
    const slug = decodeURIComponent(cleanPath.slice('/portfolio/'.length));
    const item = portfolio.find((p) => p.slug === slug || p.id === slug);
    if (item) {
      const cover = item.coverImage?.startsWith('http')
        ? item.coverImage
        : `${CANONICAL_ORIGIN}${item.coverImage || '/images/hero-poster.jpg'}`;
      return {
        status: 200,
        title: `${item.title} | استودیو تبلیغاتی هورام`,
        description: item.summary || `${item.title} — نمونه‌کار اختصاصی استودیو تبلیغاتی هورام`,
        canonical: `${CANONICAL_ORIGIN}/portfolio/${encodeURIComponent(item.slug)}`,
        robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
        ogType: item.videoPreviewUrl ? 'video.other' : 'article',
        ogImage: cover,
        bodyHtml: `
          ${navHtml}
          <main>
            <article>
              <h1>${escapeHtml(item.title)}</h1>
              <p>${escapeHtml(item.summary || '')}</p>
              ${item.challenge ? `<h2>چالش پروژه</h2><p>${escapeHtml(item.challenge)}</p>` : ''}
              ${item.solution ? `<h2>راهکار هورام</h2><p>${escapeHtml(item.solution)}</p>` : ''}
            </article>
          </main>
        `,
      };
    }
  }

  if (cleanPath === '/about') {
    return {
      status: 200,
      title: 'درباره استودیو تبلیغاتی هورام | فلسفه، مانیفست و هویت برند',
      description:
        'آشنایی با فلسفه، مانیفست و ارزش‌های استودیو تبلیغاتی هورام؛ نگاه استراتژیک ما به تولید تیزر، طراحی وب‌سایت و خلق روایت‌های خلاق برای برندهای پیشرو.',
      canonical: `${CANONICAL_ORIGIN}/about`,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
      ogImage: `${CANONICAL_ORIGIN}/images/hero-poster.jpg`,
      bodyHtml: `
        ${navHtml}
        <main>
          <h1>درباره استودیو تبلیغاتی هورام</h1>
          <p>«هورام» در ریشه اصیل زبان فارسی نماد آزادگی اندیشه، روشنایی و خرمی است. ما در استودیو هورام آثار تبلیغاتی و دیجیتال ماندگار خلق می‌کنیم.</p>
        </main>
      `,
    };
  }

  if (cleanPath === '/process') {
    return {
      status: 200,
      title: 'فرآیند ۵ مرحله‌ای تولید اثر و طراحی | استودیو تبلیغاتی هورام',
      description:
        'نقشه راه و مراحل گام به گام همکاری با استودیو هورام؛ از بریفینگ استراتژیک و سناریونویسی تا پیش‌تولید، تولید ژنراتیو، تدوین سینمایی و تحویل نهایی.',
      canonical: `${CANONICAL_ORIGIN}/process`,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
      ogImage: `${CANONICAL_ORIGIN}/images/hero-poster.jpg`,
      bodyHtml: `
        ${navHtml}
        <main>
          <h1>فرآیند شفاف و مهندسی‌شده همکاری در استودیو هورام</h1>
          <p>مراحل ۵ گانه طراحی و تولید تیزر تبلیغاتی، کمپین و وب‌سایت از استراتژی و ایده‌پردازی تا تحویل نهایی 4K و استقرار.</p>
        </main>
      `,
    };
  }

  if (cleanPath === '/contact') {
    return {
      status: 200,
      title: 'ثبت استعلام آنلاین پروژه و مشاوره | استودیو تبلیغاتی هورام',
      description:
        'فرم آنلاین ثبت استعلام تولید فیلم و تیزر تبلیغاتی، استعلام هزینه ساخت ویدیوهای هوش مصنوعی و طراحی وب‌سایت. پاسخگویی و مشاوره تخصصی ظرف ۲۴ ساعت کاری.',
      canonical: `${CANONICAL_ORIGIN}/contact`,
      robots: 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1',
      ogType: 'website',
      ogImage: `${CANONICAL_ORIGIN}/images/hero-poster.jpg`,
      bodyHtml: `
        ${navHtml}
        <main>
          <h1>تماس و ثبت سفارش در استودیو تبلیغاتی هورام</h1>
          <p>برای سفارش تولید فیلم تبلیغاتی، ساخت تیزر محصول یا طراحی وب‌سایت، استعلام خود را ثبت کنید.</p>
        </main>
      `,
    };
  }

  // Fallback for unknown SPA routes: keep canonical at homepage to avoid duplicate URL indexing
  return {
    status: 200,
    title: 'استودیو تبلیغاتی هورام | تیزر تبلیغاتی هوش مصنوعی و طراحی وب‌سایت',
    description:
      'استودیو تبلیغاتی هورام؛ خلق فیلم‌ها و تیزرهای تبلیغاتی سینمایی، ویدیوهای تجاری معرفی محصول و طراحی و توسعه وب‌سایت‌های مدرن برای برندهای پیشرو.',
    canonical: `${CANONICAL_ORIGIN}/`,
    robots: 'index, follow',
    ogType: 'website',
    ogImage: `${CANONICAL_ORIGIN}/images/hero-poster.jpg`,
    bodyHtml: `
      ${navHtml}
      <main>
        <h1>استودیو تبلیغاتی هورام</h1>
        <p>تولید فیلم‌های تبلیغاتی هوش مصنوعی، تیزرهای تجاری محصول و طراحی وب‌سایت‌های مدرن.</p>
      </main>
    `,
  };
}

export function renderSeoHtml(templateHtml, reqPath, db) {
  const meta = buildRouteMeta(reqPath, db);
  let html = templateHtml;

  const escapedTitle = escapeHtml(meta.title);
  const escapedDesc = escapeHtml(meta.description);
  const escapedCanonical = escapeHtml(meta.canonical);
  const escapedOgImage = escapeHtml(meta.ogImage);

  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapedTitle}</title>`);
  html = html.replace(
    /<meta\s+name=["']description["'][^>]*>/i,
    `<meta name="description" content="${escapedDesc}" />`
  );
  html = html.replace(
    /<meta\s+name=["']robots["'][^>]*>/i,
    `<meta name="robots" content="${escapeHtml(meta.robots)}" />`
  );
  html = html.replace(
    /<link\s+rel=["']canonical["'][^>]*>/i,
    `<link rel="canonical" href="${escapedCanonical}" />`
  );
  html = html.replace(
    /<meta\s+property=["']og:type["'][^>]*>/i,
    `<meta property="og:type" content="${escapeHtml(meta.ogType)}" />`
  );
  html = html.replace(
    /<meta\s+property=["']og:image["'][^>]*>/i,
    `<meta property="og:image" content="${escapedOgImage}" />`
  );
  html = html.replace(
    /<meta\s+name=["']twitter:image["'][^>]*>/i,
    `<meta name="twitter:image" content="${escapedOgImage}" />`
  );

  // Inject dynamic og:title, og:description, og:url if present or before </head>
  const extraHeadTags = [
    `<meta property="og:title" content="${escapedTitle}" />`,
    `<meta property="og:description" content="${escapedDesc}" />`,
    `<meta property="og:url" content="${escapedCanonical}" />`,
    `<meta name="twitter:title" content="${escapedTitle}" />`,
    `<meta name="twitter:description" content="${escapedDesc}" />`,
  ].join('\n    ');

  if (/<meta\s+property=["']og:title["'][^>]*>/i.test(html)) {
    html = html
      .replace(/<meta\s+property=["']og:title["'][^>]*>/i, `<meta property="og:title" content="${escapedTitle}" />`)
      .replace(/<meta\s+property=["']og:description["'][^>]*>/i, `<meta property="og:description" content="${escapedDesc}" />`)
      .replace(/<meta\s+property=["']og:url["'][^>]*>/i, `<meta property="og:url" content="${escapedCanonical}" />`)
      .replace(/<meta\s+name=["']twitter:title["'][^>]*>/i, `<meta name="twitter:title" content="${escapedTitle}" />`)
      .replace(/<meta\s+name=["']twitter:description["'][^>]*>/i, `<meta name="twitter:description" content="${escapedDesc}" />`);
  } else {
    html = html.replace('</head>', `    ${extraHeadTags}\n  </head>`);
  }

  // Inject semantic SSR preview content inside #root so Googlebot sees full Persian content immediately
  // (React 18 createRoot cleanly replaces #root children upon mount on client)
  html = html.replace(
    '<div id="root"></div>',
    `<div id="root"><div class="sr-only">${meta.bodyHtml}</div></div>`
  );

  return { status: meta.status, html };
}
