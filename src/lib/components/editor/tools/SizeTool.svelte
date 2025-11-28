<script lang="ts">
    import { Button } from "$lib/components/ui/button";
    import { Label } from "$lib/components/ui/label";
    import { editorState } from "$lib/stores/editorState.svelte";

    const sizes = [
        { label: "Card (55x85mm)", width: 325, height: 500 },
        { label: "Square (1:1)", width: 500, height: 500 },
        { label: "Story (9:16)", width: 360, height: 640 },
        { label: "Post (4:5)", width: 400, height: 500 },
    ];

    function setSize(width: number, height: number) {
        editorState.canvasWidth = width;
        editorState.canvasHeight = height;
    }
</script>

<div class="flex flex-col gap-4">
    <Label>Canvas Size</Label>
    <div class="grid grid-cols-2 gap-2">
        {#each sizes as size}
            <Button
                variant={editorState.canvasWidth === size.width &&
                editorState.canvasHeight === size.height
                    ? "default"
                    : "outline"}
                class="h-auto py-4 flex flex-col gap-1"
                onclick={() => setSize(size.width, size.height)}
            >
                <span class="font-bold">{size.label}</span>
                <span class="text-xs text-muted-foreground"
                    >{size.width} x {size.height}px</span
                >
            </Button>
        {/each}
    </div>
</div>
