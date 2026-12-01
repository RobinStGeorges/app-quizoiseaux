<script lang="ts">
  let { src, alt, small = false }: { src: string; alt: string; small?: boolean } = $props();
  let loaded = $state(false);
  let failed = $state(false);
</script>

<div class="photo" class:small class:loaded>
  {#if failed}
    <p class="fc-muted">Photo indisponible</p>
  {:else}
    <img {src} {alt} onload={() => (loaded = true)} onerror={() => (failed = true)} />
  {/if}
</div>

<style>
  .photo {
    position: relative;
    display: grid;
    place-items: center;
    width: 100%;
    aspect-ratio: 4 / 3;
    max-height: 42vh;
    overflow: hidden;
    border-radius: var(--fc-radius);
    background: var(--fc-surface);
    border: 1px solid var(--fc-border);
  }
  .photo.small {
    width: 96px;
    flex: none;
    aspect-ratio: 1;
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    opacity: 0;
    transition: opacity 0.2s;
  }
  .loaded img {
    opacity: 1;
  }
  p {
    margin: 0;
    font-size: 0.85rem;
    text-align: center;
  }
</style>
