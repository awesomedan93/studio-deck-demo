<?php
/**
 * Export the `project` post type into the deck's projects.json.
 *
 * Run through wp-cli so ACF and the taxonomies resolve exactly as they do on
 * the site, and so featured images can be copied straight off disk rather than
 * fetched over HTTP:
 *
 *   wp --path=/path/to/wordpress eval-file scripts/export-from-wp.php \
 *      /path/to/testpresentation
 *
 * Reads only. The single thing it writes outside the deck is nothing — images
 * are copied out of uploads, never back into them.
 */

$dest = rtrim($args[0] ?? getcwd(), '/');
$imgDir = "$dest/public/projects";
$outFile = "$dest/src/data/projects.json";

if (!is_dir($imgDir) && !mkdir($imgDir, 0755, true)) {
    fwrite(STDERR, "cannot create $imgDir\n");
    exit(1);
}

/** Plain text out of the editor's HTML, clamped on a sentence where possible. */
function plain($html, $max = null) {
    $s = trim(preg_replace('/\s+/u', ' ', html_entity_decode(
        strip_tags((string) $html), ENT_QUOTES | ENT_HTML5, 'UTF-8')));
    if ($s === '' || $max === null || mb_strlen($s) <= $max) return $s;
    $cut = mb_substr($s, 0, $max);
    // Prefer ending on a sentence, then a word, before falling back to a hard cut.
    if (($dot = mb_strrpos($cut, '. ')) !== false && $dot > $max * 0.5) {
        return mb_substr($cut, 0, $dot + 1);
    }
    if (($sp = mb_strrpos($cut, ' ')) !== false) $cut = mb_substr($cut, 0, $sp);
    return rtrim($cut, " ,;:-") . "\u{2026}";
}

function terms($id, $tax) {
    $t = wp_get_post_terms($id, $tax, ['fields' => 'names']);
    return is_wp_error($t) ? [] : array_values(array_map('html_entity_decode', $t));
}

/**
 * One still into the bundle: downscaled, re-encoded, named deterministically
 * so a re-export overwrites instead of accumulating. Animated sources give up
 * their first frame — 698 gallery clips is not a thing to ship.
 */
function still($srcPath, $destPath, $maxWidth) {
    exec(sprintf(
        'ffmpeg -y -v error -i %s -vf "scale=\'min(%d,iw)\':-2:flags=lanczos" -frames:v 1 -q:v 5 %s',
        escapeshellarg($srcPath), $maxWidth, escapeshellarg($destPath)), $o, $rc);
    return $rc === 0 && is_file($destPath) ? filesize($destPath) : 0;
}

$posts = get_posts([
    'post_type' => 'project',
    'post_status' => 'publish',
    'numberposts' => -1,
    'orderby' => 'title',
    'order' => 'ASC',
]);

$out = [];
$copied = 0; $shots = 0; $bytes = 0; $missing = []; $untitled = [];

foreach ($posts as $post) {
    $id = $post->ID;

    $clients      = terms($id, 'client');
    $deliverables = terms($id, 'deliverable');
    $industries   = terms($id, 'industry');
    $prices       = terms($id, 'price');

    $challenge = plain(get_post_meta($id, 'challenge', true));
    $solution  = plain(get_post_meta($id, 'solution', true));
    $results   = plain(get_post_meta($id, 'results', true));

    /* Featured media, straight off disk and down to a size that belongs in a
       web bundle. Animated GIFs — 44 of them here, one of them 84 MB — become
       an MP4 plus a poster frame; stills become a 1600px JPEG. */
    $image = null; $video = null;
    if ($thumb = get_post_thumbnail_id($id)) {
        $path = get_attached_file($thumb);
        if ($path && is_file($path)) {
            $slug = $post->post_name;
            $isAnimated = strtolower(pathinfo($path, PATHINFO_EXTENSION)) === 'gif'
                && (int) shell_exec(sprintf(
                    'ffprobe -v error -count_frames -select_streams v:0 '
                    . '-show_entries stream=nb_read_frames -of csv=p=0 %s 2>/dev/null',
                    escapeshellarg($path))) > 1;

            if ($isAnimated) {
                $mp4 = "$imgDir/$slug.mp4";
                exec(sprintf(
                    'ffmpeg -y -v error -i %s -vf "scale=\'min(1280,iw)\':-2:flags=lanczos,fps=24" '
                    . '-c:v libx264 -crf 27 -preset veryfast -pix_fmt yuv420p '
                    . '-movflags +faststart -an %s',
                    escapeshellarg($path), escapeshellarg($mp4)), $o, $rc);
                if ($rc === 0 && is_file($mp4)) { $video = "/projects/$slug.mp4"; $bytes += filesize($mp4); }
            }

            $jpg = "$imgDir/$slug.jpg";
            exec(sprintf(
                'ffmpeg -y -v error -i %s -vf "scale=\'min(1600,iw)\':-2:flags=lanczos" '
                . '-frames:v 1 -q:v 4 %s',
                escapeshellarg($path), escapeshellarg($jpg)), $o2, $rc2);
            if ($rc2 === 0 && is_file($jpg)) { $image = "/projects/$slug.jpg"; $copied++; $bytes += filesize($jpg); }
        }
    }
    /* The ACF gallery, which is where most of the work actually lives: 698
       images across this library against 146 featured ones. Each slide cycles
       through them, so they are sized for a full-screen half-panel. */
    $gallery = [];
    $galleryIds = get_post_meta($id, 'gallery', true);
    foreach (is_array($galleryIds) ? $galleryIds : [] as $n => $attId) {
        $src = get_attached_file((int) $attId);
        if (!$src || !is_file($src)) continue;
        $name = sprintf('%s-%02d.jpg', $post->post_name, $n + 1);
        if ($size = still($src, "$imgDir/$name", 1400)) {
            $gallery[] = "/projects/$name";
            $bytes += $size;
            $shots++;
        }
    }

    if (!$image) $missing[] = $post->post_title ?: "#$id";
    if (trim($post->post_title) === '') $untitled[] = "#$id (" . ($clients[0] ?? 'no client') . ")";

    // Only keys with something in them, so normalize.ts can apply its defaults.
    $rec = array_filter([
        'id'         => $post->post_name,
        'title'      => html_entity_decode($post->post_title),
        'client'     => $clients[0] ?? null,
        'category'   => $deliverables[0] ?? null,
        'discipline' => $deliverables,
        // Industries only: price has its own field, and listing it in both
        // places printed the band twice on the slide.
        'tags'       => $industries,
        'year'       => (int) substr($post->post_date, 0, 4),
        'summary'    => plain(get_post_meta($id, 'challenge', true), 170),
        'blurb'      => $challenge,
        'solution'   => $solution,
        'results'    => $results,
        'price'      => $prices[0] ?? null,
        'industry'   => $industries[0] ?? null,
        'image'      => $image,
        'video'      => $video,
        'gallery'    => $gallery,
        'url'        => get_permalink($id),
    ], fn($v) => $v !== null && $v !== '' && $v !== []);

    $out[] = $rec;
}

file_put_contents($outFile, json_encode($out,
    JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "\n");

fwrite(STDERR, sprintf(
    "%d projects → %s\n%d featured + %d gallery images → %s (%.1f MB)\n",
    count($out), $outFile, $copied, $shots, $imgDir, $bytes / 1048576));
if ($missing) {
    fwrite(STDERR, "no featured image: " . implode('; ', $missing) . "\n");
}
if ($untitled) {
    // The deck drops these rather than inventing a heading for a client slide.
    fwrite(STDERR, "NO TITLE IN WORDPRESS, will not be imported: "
        . implode('; ', $untitled) . "\n");
}
