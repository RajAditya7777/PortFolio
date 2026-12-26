import { Environment, Lightformer } from "@react-three/drei";
import { colors } from "@/lib/colors";

/** Shared lighting: hard white strips for glassy edges, plus a vermilion kick. */
export function StudioLights() {
  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 6, 8]} intensity={1.7} />
      <directionalLight position={[-6, 1, 5]} intensity={0.7} />
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={5} position={[0, 5, 3]} scale={[9, 1.2, 1]} />
        <Lightformer form="rect" intensity={4} position={[-5, 0, 2]} rotation-y={Math.PI / 2} scale={[7, 0.7, 1]} />
        <Lightformer form="rect" intensity={3.5} position={[2.4, 2, 6]} rotation-y={Math.PI} scale={[1.4, 5, 1]} />
        <Lightformer form="circle" intensity={1.6} position={[-2, 3.5, 6]} rotation-y={Math.PI} scale={3} />
        <Lightformer
          form="rect"
          intensity={3}
          color={colors.vermilion}
          position={[5, -1, 1]}
          rotation-y={-Math.PI / 2}
          scale={[6, 1, 1]}
        />
      </Environment>
    </>
  );
}
