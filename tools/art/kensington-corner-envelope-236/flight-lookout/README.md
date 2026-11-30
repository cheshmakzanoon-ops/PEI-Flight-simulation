# Wing-side terrain lookout

The regular Scenery camera puts much of the airplane in front of the
town. This separate private lookout changes the viewpoint, not the
airplane or the world. Its two side views are roll-stabilized and
look toward terrain. The same aircraft remains in the scene. A
conservative sphere around it stays behind the viewing half-space;
cliff/terrain corrections either maintain both margins or decline.

The genuine stock route used the original Begin and three V presses
to enter Scenery. These [port](evidence/port.png) and
[starboard](evidence/starboard.png) frames are actual 1200×760 native
GL captures at DPR1 while the route advances. They are not a paused
screenshot with an altered HUD. The measured plane-centre/whole-sphere
geometric margin exceeds 2.95 m at both captured views, with no
airplane covering the terrain at either. The images show stock art,
not repaired roads, richer buildings, or a new installed flight mode.

The two input/pipeline records preserve optional detail and hedge
requests that aborted in those trials. Those transport results do
not qualify the images as a whole-world stock-peer or shader baseline.
The camera prototype and its pure geometric tests are separate from
V3 user releases, and standard controls and flight physics are unchanged.
