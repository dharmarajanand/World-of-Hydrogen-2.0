import {BufferGeometry, BufferAttribute, EdgesGeometry} from './vendor/three.module.js';

// Keep the original crease threshold and return only the new line coordinates.
self.onmessage = ({data: shapes}) => {
  const edges = shapes.map(({position, index}) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(position, 3));
    if (index) geometry.setIndex(new BufferAttribute(index, 1));
    return new EdgesGeometry(geometry, 32).attributes.position.array;
  });
  self.postMessage(edges, edges.map(array => array.buffer));
};
