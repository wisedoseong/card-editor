<script lang="ts">
    import TopBar from "$lib/components/editor/TopBar.svelte";
    import BottomToolbar from "$lib/components/editor/BottomToolbar.svelte";
    import ContextToolbar from "$lib/components/editor/ContextToolbar.svelte";
    import CanvasArea from "$lib/components/editor/CanvasArea.svelte";
    import { editorState } from "$lib/stores/editorState.svelte";
    import {
        Sheet,
        SheetContent,
        SheetHeader,
        SheetTitle,
    } from "$lib/components/ui/sheet";

    // Tool panels
    import TextTool from "$lib/components/editor/tools/TextTool.svelte";
    import ImageTool from "$lib/components/editor/tools/ImageTool.svelte";
    import StickerTool from "$lib/components/editor/tools/StickerTool.svelte";
    import SizeTool from "$lib/components/editor/tools/SizeTool.svelte";
    import LayerTool from "$lib/components/editor/tools/LayerTool.svelte";
    import ObjectControls from "$lib/components/editor/ObjectControls.svelte";

    let isToolOpen = $state(false);

    $effect(() => {
        // Open sheet if a tool is selected AND it's not one of the inline context tools (unless we want sheet for them too)
        // For mobile context tools like 'font', 'color', we DO want the sheet.
        isToolOpen = !!editorState.selectedTool;
    });

    function closeTool() {
        editorState.selectedTool = null;
    }
</script>

<div class="flex flex-col h-screen w-full overflow-hidden bg-background">
    <!-- Top Bar -->
    <TopBar
        onUndo={() => editorState.undo()}
        onRedo={() => editorState.redo()}
    />

    <!-- Context Toolbar (Desktop: Top, Mobile: Bottom) -->
    <!-- We place it here for Desktop flow, but it uses absolute/fixed positioning or flex order for mobile? 
         Actually, ContextToolbar has "hidden md:flex" for top part and "md:hidden" for bottom part.
         So we can place it right after TopBar.
    -->
    <ContextToolbar />

    <!-- Main Canvas Area -->
    <div class="flex-1 relative overflow-hidden bg-gray-100">
        <ObjectControls />
        <CanvasArea />
    </div>

    <!-- Bottom Toolbar (Hide on mobile if active object exists, because ContextToolbar takes its place) -->
    <div class={editorState.activeObject ? "hidden md:block" : "block"}>
        <BottomToolbar />
    </div>

    <!-- Tool Sheet (Bottom Sheet) -->
    <Sheet open={isToolOpen} onOpenChange={(open) => !open && closeTool()}>
        <SheetContent side="bottom" class="h-[300px] p-0">
            <SheetHeader class="px-4 py-2 border-b">
                <SheetTitle class="capitalize"
                    >{editorState.selectedTool} Tool</SheetTitle
                >
            </SheetHeader>

            <div class="p-4 h-full overflow-y-auto pb-10">
                {#if editorState.selectedTool === "text"}
                    <TextTool />
                {:else if editorState.selectedTool === "sticker"}
                    <StickerTool />
                {:else if editorState.selectedTool === "image"}
                    <ImageTool />
                {:else if editorState.selectedTool === "background"}
                    <SizeTool />
                {:else if editorState.selectedTool === "layers"}
                    <LayerTool />
                    <!-- Context Tools (Mobile) -->
                {:else if editorState.selectedTool === "edit"}
                    <!-- Show appropriate editing tool based on object type -->
                    {#if editorState.activeObject?.type === "i-text" || editorState.activeObject?.type === "text"}
                        <TextTool />
                    {:else if editorState.activeObject?.type === "group"}
                        <StickerTool />
                    {:else if editorState.activeObject?.type === "image"}
                        <ImageTool />
                    {/if}
                {:else if editorState.selectedTool === "font" || editorState.selectedTool === "color" || editorState.selectedTool === "opacity"}
                    <!-- Context-specific tools -->
                    {#if editorState.activeObject?.type === "i-text" || editorState.activeObject?.type === "text"}
                        <TextTool />
                    {:else if editorState.activeObject?.type === "group"}
                        <StickerTool />
                    {:else if editorState.activeObject?.type === "image"}
                        <ImageTool />
                    {/if}
                {/if}
            </div>
        </SheetContent>
    </Sheet>
</div>
